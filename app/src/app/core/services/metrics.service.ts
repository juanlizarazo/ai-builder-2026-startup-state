import { Injectable, inject } from '@angular/core';
import { Firestore, doc, docData } from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class MetricsService {
  private readonly _firestore = inject(Firestore);

  public briefingsCount(): Observable<number> {
    const metricsRef = doc(this._firestore, 'metrics', 'briefings');

    return docData(metricsRef).pipe(
      map((data) => (data as { briefingsCount?: number } | undefined)?.briefingsCount ?? 0)
    );
  }
}
