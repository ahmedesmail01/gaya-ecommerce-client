import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import type { Purchase } from '../common/purchase';

@Injectable({
    providedIn: 'root',
})
export class CheckoutService {
    private readonly http = inject(HttpClient);
    private readonly purchaseUrl = 'http://localhost:8081/api/checkout/purchase';

    placeOrder(purchase: Purchase): Observable<any> {
        return this.http.post<Purchase>(this.purchaseUrl, purchase);
    }
}
