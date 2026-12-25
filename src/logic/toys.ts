/** Шесть форм в двух расцветках и мандаринка: хватает на 12 игроков, больше в комнате не бывает. */
export const TOY_COUNT = 13;

/**
 * Какая игрушка у какого игрока. Зависит только от id, поэтому на всех телефонах одинаково,
 * и у двоих в комнате игрушки не совпадают.
 */
export function assignToys(ids: number[]): Map<number, number> {
  const toys = new Map<number, number>();
  const taken = new Set<number>();
  for (const id of [...ids].sort((a, b) => a - b)) {
    let toy = id % TOY_COUNT;
    while (taken.has(toy) && taken.size < TOY_COUNT) toy = (toy + 1) % TOY_COUNT;
    taken.add(toy);
    toys.set(id, toy);
  }
  return toys;
}
