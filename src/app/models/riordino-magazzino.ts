export interface FornitoreRiordino {
  gruppo: number;
  conto: string;
  nome: string;
}

export interface OrdineRiordino {
  anno: number;
  serie: string;
  progressivo: number;
}

export interface ArticoloRiordino {
  codice: string;
  descrizione: string;
  unita: string;
  carichi: number;
  scarichi: number;
  giacenza: number;
  inArrivo: number;
  proposta: number;
  ordini: (OrdineRiordino & {data: string; residuo: number})[];
  inArrivoPrecedenti: number;
  ordiniPrecedenti: (OrdineRiordino & {data: string | null; residuo: number})[];
}

export interface SituazioneRiordino {
  dal: string;
  al: string;
  articoli: ArticoloRiordino[];
}

export interface RigaRiordino extends ArticoloRiordino {
  selezionato: boolean;
  quantita: number | null;
}
