import type { Data, Op } from '../types';

/** Dónde viven los datos. La app solo conoce esta interfaz. */
export interface Repo {
  load(): Promise<Data>;
  /** Aplica todo o nada */
  apply(ops: Op[]): Promise<void>;
}
