import {
  calculateMaxHp,
  deriveAbilityScore,
  validatePointBuy,
  type CharacterDto,
  type CharacterLiveState,
  type CreateCharacterDto,
} from '@magpies-hoard/domain';
import { HttpError } from '../middleware/errorHandler.js';
import type { ICharacterRepository } from '../repositories/characterRepository.js';
import type { IRulesRepository } from '../repositories/rulesRepository.js';

export interface ICharacterService {
  create(userId: string, input: CreateCharacterDto): Promise<CharacterDto>;
}

export class CharacterService implements ICharacterService {
  private readonly characterRepo: ICharacterRepository;
  private readonly rulesRepo: IRulesRepository;

  public constructor(characterRepo: ICharacterRepository, rulesRepo: IRulesRepository) {
    this.characterRepo = characterRepo;
    this.rulesRepo = rulesRepo;
  }

  public async create(userId: string, input: CreateCharacterDto): Promise<CharacterDto> {
    const mode = input.abilityMode ?? 'point-buy';
    if (mode !== 'manual') {
      const check = validatePointBuy(input.abilityScores);
      if (!check.valid) {
        throw new HttpError(400, check.errors.join(' '));
      }
    }

    const classes = await this.rulesRepo.findClasses();
    const matchedClass = classes.find((c) => c.id === input.classIndex);
    const hitDie = matchedClass?.hitDie ?? 10;

    const conInput = input.abilityScores.find((s) => s.ability === 'CON');
    const conMod = conInput ? deriveAbilityScore(conInput).modifier : 0;

    const maxHp = calculateMaxHp({
      hitDie,
      level: input.level,
      conModifier: conMod,
    });

    const initialLiveState: CharacterLiveState = {
      currentHp: maxHp,
      tempHp: 0,
      expendedHitDice: 0,
      deathSaveSuccesses: 0,
      deathSaveFailures: 0,
      gp: 0,
      sp: 0,
      cp: 0,
    };

    return this.characterRepo.create(userId, input, initialLiveState);
  }
}
