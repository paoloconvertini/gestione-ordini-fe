import {Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {environment} from '../../../environments/environment';
import {FornitoreRiordino, OrdineRiordino, RigaRiordino, SituazioneRiordino} from '../../models/riordino-magazzino';

@Injectable({providedIn: 'root'})
export class RiordinoMagazzinoService {
  private readonly url = environment.baseUrl + 'riordino';

  constructor(private http: HttpClient) {}

  fornitori() {
    return this.http.get<FornitoreRiordino[]>(this.url + '/fornitori');
  }

  cerca({gruppo, conto}: FornitoreRiordino, mesi: number, senzaScarichi: boolean) {
    return this.http.get<SituazioneRiordino>(this.url, {params: {gruppo, conto, mesi, senzaScarichi}});
  }

  crea({gruppo, conto}: FornitoreRiordino, mesi: number, selezione: RigaRiordino[]) {
    const righe = selezione.map(({codice, quantita, inArrivo, giacenza, scarichi}) =>
      ({codice, quantita, inArrivo, giacenza, scarichi}));
    return this.http.post<OrdineRiordino>(this.url, {gruppo, conto, mesi, righe});
  }
}
