import {Component, OnInit, TemplateRef} from '@angular/core';
import {MatDialog} from '@angular/material/dialog';
import {finalize} from 'rxjs';
import {FornitoreRiordino, RigaRiordino, SituazioneRiordino} from '../../models/riordino-magazzino';
import {RiordinoMagazzinoService} from '../../services/riordino-magazzino/riordino-magazzino.service';

@Component({
  selector: 'app-riordino-magazzino',
  templateUrl: './riordino-magazzino.component.html',
  styleUrls: ['./riordino-magazzino.component.css']
})
export class RiordinoMagazzinoComponent implements OnInit {
  readonly periodi = Array.from({length: 10}, (_, i) => i + 3);
  mesi = 3;
  fornitori: FornitoreRiordino[] = [];
  suggerimenti: FornitoreRiordino[] = [];
  filtro: string | FornitoreRiordino = '';
  situazione?: SituazioneRiordino;
  righe: RigaRiordino[] = [];
  visibili: RigaRiordino[] = [];
  selezione: RigaRiordino[] = [];
  senzaScarichi = false;
  soloProposte = false;
  private tuttiCaricati = false;
  pagina = 0;
  dimensione = 50;
  occupato = false;
  errore = '';
  esito = '';
  dettaglio?: RigaRiordino;

  constructor(private service: RiordinoMagazzinoService, public dialog: MatDialog) {}

  ngOnInit() {
    this.occupato = true;
    this.service.fornitori().pipe(finalize(() => this.occupato = false)).subscribe({
      next: lista => this.fornitori = this.suggerimenti = lista,
      error: () => this.errore = 'Impossibile caricare i fornitori. Ricarica la pagina.'
    });
  }

  get fornitore() {
    return typeof this.filtro === 'string' ? null : this.filtro;
  }

  nome = (f: FornitoreRiordino | string) => typeof f === 'string' ? f :
    f ? f.nome + ' · ' + f.gruppo + '/' + f.conto : '';

  nuovaRicerca() {
    if (this.occupato) return;
    this.mesi = 3;
    this.dimensione = 50;
    this.senzaScarichi = this.soloProposte = false;
    this.reset();
    this.filtro = '';
    this.suggerimenti = this.fornitori;
  }

  cambiaFornitore(valore: string | FornitoreRiordino) {
    if (this.occupato || this.situazione) return;
    this.filtro = valore;
    const testo = typeof valore === 'string' ? valore.toLowerCase().trim() : '';
    this.suggerimenti = this.fornitori.filter(f => this.nome(f).toLowerCase().includes(testo));
    this.reset();
  }

  private reset() {
    this.pagina = 0;
    this.dettaglio = undefined;
    this.tuttiCaricati = false;
    this.situazione = undefined;
    this.righe = this.visibili = this.selezione = [];
    this.errore = this.esito = '';
  }

  cerca() {
    if (!this.fornitore || this.occupato || this.situazione) return;
    this.reset();
    this.occupato = true;
    this.service.cerca(this.fornitore, this.mesi, this.senzaScarichi).pipe(finalize(() => this.occupato = false)).subscribe({
      next: dati => {
        this.tuttiCaricati = this.senzaScarichi;
        this.situazione = dati;
        this.righe = dati.articoli.map(a => ({...a, quantita: a.proposta,
          selezionato: a.proposta > 0 && (this.senzaScarichi || a.scarichi !== 0)}));
        this.filtra();
      },
      error: () => this.errore = 'Ricerca non riuscita. Riprova.'
    });
  }

  mostraSenzaScarichi(mostra: boolean) {
    if (!mostra || this.tuttiCaricati || !this.fornitore) {
      this.senzaScarichi = mostra;
      this.filtra();
      return;
    }
    this.occupato = true;
    this.errore = '';
    this.service.cerca(this.fornitore, this.mesi, true).pipe(finalize(() => this.occupato = false)).subscribe({
      next: dati => {
        const esistenti = new Map(this.righe.map(r => [r.codice, r]));
        this.righe = dati.articoli.map(a => esistenti.get(a.codice) ??
          {...a, quantita: a.proposta, selezionato: a.proposta > 0});
        this.senzaScarichi = this.tuttiCaricati = true;
        this.filtra();
      },
      error: () => {
        this.senzaScarichi = false;
        this.errore = 'Impossibile caricare gli articoli senza scarichi.';
      }
    });
  }

  filtra() {
    this.pagina = 0;
    this.visibili = this.righe.filter(a => (this.senzaScarichi || a.scarichi !== 0)
      && (!this.soloProposte || a.proposta > 0));
    this.aggiornaSelezione();
  }

  aggiornaSelezione() {
    this.selezione = this.visibili.filter(a => a.selezionato);
  }

  modifica(riga: RigaRiordino, valore: number | null) {
    riga.quantita = valore;
    riga.selezionato = valore !== 0;
    this.aggiornaSelezione();
  }

  valida(riga: RigaRiordino) {
    const q = riga.quantita;
    return q != null && Number.isFinite(q) && q > 0 && Number(q.toFixed(3)) === q;
  }

  get puoCreare() {
    return !this.occupato && !!this.selezione.length && this.selezione.every(a => this.valida(a));
  }

  riepilogo(template: TemplateRef<unknown>) {
    const fornitore = this.fornitore;
    const situazione = this.situazione;
    if (!fornitore || !situazione || !this.puoCreare) return;
    this.dialog.open(template, {width: '760px', maxWidth: '96vw'}).afterClosed().subscribe(ok => {
      if (!ok || this.fornitore !== fornitore || this.situazione !== situazione || !this.puoCreare) return;
      this.occupato = true;
      this.errore = '';
      this.service.crea(fornitore, this.mesi, this.selezione)
        .pipe(finalize(() => this.occupato = false)).subscribe({
          next: o => {
            this.reset();
            this.esito = 'Ordine ' + o.anno + '/' + o.serie + '/' + o.progressivo + ' creato. Completa i prezzi e le condizioni in Plurima.';
          },
          error: e => this.errore = e.error?.message || 'Esito non disponibile. Verifica gli ordini in Plurima prima di riprovare.'
        });
    });
  }
}
