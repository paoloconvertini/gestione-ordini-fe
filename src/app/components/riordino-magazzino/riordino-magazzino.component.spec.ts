import {TestBed} from '@angular/core/testing';
import {FormsModule} from '@angular/forms';
import {NoopAnimationsModule} from '@angular/platform-browser/animations';
import {MatAutocompleteModule} from '@angular/material/autocomplete';
import {MatButtonModule} from '@angular/material/button';
import {MatCardModule} from '@angular/material/card';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatDialogModule} from '@angular/material/dialog';
import {MatIconModule} from '@angular/material/icon';
import {MatInputModule} from '@angular/material/input';
import {MatPaginatorModule} from '@angular/material/paginator';
import {MatSelectModule} from '@angular/material/select';
import {of, Subject} from 'rxjs';
import {SituazioneRiordino} from '../../models/riordino-magazzino';
import {RiordinoMagazzinoComponent} from './riordino-magazzino.component';
import {RiordinoMagazzinoService} from '../../services/riordino-magazzino/riordino-magazzino.service';

describe('Reintegro scorte', () => {
  const fornitore = {gruppo: 2351, conto: '000100', nome: 'Test'};
  const a = {codice: 'A', descrizione: 'Raccordo', unita: 'PZ', carichi: 180, scarichi: 277,
    giacenza: 81, inArrivo: 50, proposta: 146, ordini: [{anno: 2026, serie: 'B', progressivo: 7, data: '2026-10-10', residuo: 50}],
    inArrivoPrecedenti: 0, ordiniPrecedenti: []};
  let service: jasmine.SpyObj<RiordinoMagazzinoService>;
  beforeEach(async () => {
    service = jasmine.createSpyObj('RiordinoMagazzinoService', ['fornitori', 'cerca', 'crea']);
    service.fornitori.and.returnValue(of([fornitore]));
    service.cerca.and.returnValue(of({dal:'2026-09-22', al:'2026-12-22', articoli: [
      a, {...a, codice:'B', scarichi:0, proposta:0}, {...a, codice:'C', giacenza:300, proposta:0}
    ]}));
    service.crea.and.returnValue(of({anno:2026, serie:'B', progressivo:8}));
    await TestBed.configureTestingModule({
      declarations: [RiordinoMagazzinoComponent],
      imports: [FormsModule, NoopAnimationsModule, MatAutocompleteModule, MatButtonModule, MatCardModule,
        MatCheckboxModule, MatDialogModule, MatIconModule, MatInputModule, MatPaginatorModule, MatSelectModule],
      providers: [{provide: RiordinoMagazzinoService, useValue: service}]
    }).compileComponents();
  });

  function carica() {
    const fixture = TestBed.createComponent(RiordinoMagazzinoComponent);
    fixture.detectChanges();
    fixture.componentInstance.cambiaFornitore(fornitore);
    fixture.componentInstance.cerca();
    fixture.detectChanges();
    return fixture;
  }

  it('nasconde gli articoli senza scarichi e conserva le modifiche attraverso i filtri', () => {
    const fixture = carica();
    const c = fixture.componentInstance;
    expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(2);
    expect(c.selezione.map(r => r.quantita)).toEqual([146]);
    c.mostraSenzaScarichi(true);
    expect(c.visibili.length).toBe(3);
    c.modifica(c.righe[1],5);
    c.mostraSenzaScarichi(false);
    expect(c.selezione.length).toBe(1);
    c.mostraSenzaScarichi(true);
    expect(c.selezione[1].quantita).toBe(5);
  });

  it('blocca quantità non valide', () => {
    const c = carica().componentInstance;
    for (const q of [null, 0, -1, 1.1234]) {
      c.modifica(c.righe[0], q);
      expect(c.puoCreare).toBeFalse();
    }
    c.modifica(c.righe[0], 1.25);
    expect(c.puoCreare).toBeTrue();
  });

  it('blocca il fornitore e azzera anche le selezioni nascoste prima di passare a un altro conto', async () => {
    const fixture = carica();
    const c = fixture.componentInstance;
    await fixture.whenStable();
    const altro = {...fornitore, conto: '000101'};
    expect(fixture.nativeElement.querySelector('#riordino-fornitore').disabled).toBeTrue();
    c.modifica(c.righe[0], 7);
    c.modifica(c.righe[2], 13);
    c.soloProposte = true;
    c.filtra();
    c.cambiaFornitore(altro);
    c.cerca();
    expect(c.fornitore).toEqual(fornitore);
    expect(service.cerca).toHaveBeenCalledTimes(1);
    c.dettaglio = c.righe[0];
    c.pagina = 2;
    c.dimensione = 100;
    c.senzaScarichi = true;
    fixture.nativeElement.querySelector('.nuova').click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(c.situazione).toBeUndefined();
    expect(c.fornitore).toBeNull();
    expect(c.righe).toEqual([]);
    expect(c.visibili).toEqual([]);
    expect(c.selezione).toEqual([]);
    expect(c.dettaglio).toBeUndefined();
    expect([c.pagina,c.dimensione,c.mesi]).toEqual([0,50,3]);
    expect(c.soloProposte || c.senzaScarichi || c.puoCreare).toBeFalse();
    expect(fixture.nativeElement.querySelector('#riordino-fornitore').value).toBe('');
    c.cambiaFornitore(altro);
    c.cerca();
    expect(service.cerca).toHaveBeenCalledWith(altro,3,false);
    expect(c.selezione.map(r => r.quantita)).toEqual([146]);
    expect(c.righe[2].selezionato).toBeFalse();
  });

  it('non cambia conto durante una ricerca in corso', () => {
    const fixture = TestBed.createComponent(RiordinoMagazzinoComponent);
    const c = fixture.componentInstance;
    const risposta = new Subject<SituazioneRiordino>();
    service.cerca.and.returnValue(risposta);
    c.cambiaFornitore(fornitore);
    c.cerca();
    c.nuovaRicerca();
    c.cambiaFornitore({...fornitore, conto:'000101'});
    c.cerca();
    expect(service.cerca).toHaveBeenCalledTimes(1);
    expect(c.fornitore).toEqual(fornitore);
    risposta.complete();
  });

  it('mantiene i due filtri affiancati e il valore di 12 mesi leggibile', async () => {
    const fixture = TestBed.createComponent(RiordinoMagazzinoComponent);
    fixture.componentInstance.mesi = 12;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const root = fixture.nativeElement;
    const campi = root.querySelectorAll('.campo');
    const valore = root.querySelector('.mat-mdc-select-value');
    expect(valore.textContent).toContain('12 mesi');
    for (const width of [1100, 620, 360]) {
      root.style.display = 'block';
      root.style.width = width + 'px';
      expect(campi[0].offsetTop).toBe(campi[1].offsetTop);
      expect(campi[0].offsetWidth).toBeLessThanOrEqual(410);
      expect(valore.scrollWidth).toBeLessThanOrEqual(valore.clientWidth);
      expect(campi[1].querySelector('label').offsetHeight).toBeLessThan(30);
    }
  });

  it('invia la quantità modificata solo alla conferma del riepilogo', async () => {
    const fixture = carica();
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('input[type=number]');
    input.value = '121';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    fixture.nativeElement.querySelector('footer button').click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(service.crea).not.toHaveBeenCalled();
    const conferma = document.querySelector<HTMLButtonElement>('mat-dialog-actions button:last-child')!;
    conferma.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(service.crea).toHaveBeenCalledTimes(1);
    expect(service.crea.calls.first().args[2].map(r => r.quantita)).toEqual([121]);
    expect(fixture.componentInstance.esito).toContain('2026/B/8');
  });
});
