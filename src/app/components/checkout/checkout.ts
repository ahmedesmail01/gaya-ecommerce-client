import { HttpClient } from '@angular/common/http';
import { CurrencyPipe } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { Address } from '../../common/address';
import {
  emptyCheckoutForm,
  type CheckoutFormModel,
} from '../../common/checkout-form';
import { detectCardBrand, formatCardNumber } from '../../common/credit-card';
import { Customer } from '../../common/customer';
import { Order } from '../../common/order';
import { OrderItem } from '../../common/order-item';
import { Purchase } from '../../common/purchase';
import { CartService } from '../../services/cart';
import { FieldErrors } from '../field-errors/field-errors';
import { AddressFields } from './address-fields/address-fields';
import { checkoutSchema } from './checkout.schema';

@Component({
  imports: [CurrencyPipe, RouterLink, FormRoot, FormField, FieldErrors, AddressFields],
  selector: 'app-checkout',
  styleUrl: './checkout.css',
  templateUrl: './checkout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Checkout {
  private readonly cartService = inject(CartService);
  private readonly http = inject(HttpClient);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  private readonly purchaseUrl = 'http://localhost:8081/api/checkout/purchase';

  protected readonly cartItems = this.cartService.cartItems;
  protected readonly totalPrice = toSignal(this.cartService.totalPrice, {
    initialValue: 0,
  });
  protected readonly totalQuantity = toSignal(this.cartService.totalQuantity, {
    initialValue: 0,
  });

  private readonly model = signal<CheckoutFormModel>(emptyCheckoutForm());

  protected readonly checkoutForm = form(this.model, checkoutSchema, {
    submission: {
      action: async () => {
        this.placeOrder();
        return undefined;
      },
      onInvalid: () => this.focusFirstInvalidField(),
    },
  });

  protected readonly orderPlaced = signal(false);

  protected readonly cardBrand = computed(
    () => detectCardBrand(this.checkoutForm.creditCard.cardNumber().value())?.name,
  );

  protected readonly months = Array.from({ length: 12 }, (_, i) =>
    String(i + 1).padStart(2, '0'),
  );
  protected readonly years = Array.from({ length: 11 }, (_, i) =>
    String(new Date().getFullYear() + i),
  );

  /** Keeps only digits and groups them as the user types. */
  protected formatCardNumber(event: Event) {
    this.reformat(event, formatCardNumber, this.checkoutForm.creditCard.cardNumber().value);
  }

  protected formatSecurityCode(event: Event) {
    this.reformat(
      event,
      (v) => v.replace(/\D/g, '').slice(0, 4),
      this.checkoutForm.creditCard.securityCode().value,
    );
  }

  /** Updates both the element and the model, so it works whichever input listener runs first. */
  private reformat(
    event: Event,
    format: (value: string) => string,
    model: { set(value: string): void },
  ) {
    const input = event.target as HTMLInputElement;
    const formatted = format(input.value);
    if (formatted !== input.value) input.value = formatted;
    model.set(formatted);
  }

  private placeOrder() {
    const value = this.model();

    const billingAddr = value.billingSameAsShipping
      ? value.shippingAddress
      : value.billingAddress;

    const toAddress = (a: typeof value.shippingAddress) =>
      new Address(a.street, a.city, a.state, a.country, a.zipCode);

    const purchase = new Purchase(
      new Customer(
        value.customer.firstName,
        value.customer.lastName,
        value.customer.email
      ),
      toAddress(value.shippingAddress),
      toAddress(billingAddr),
      new Order(this.totalQuantity(), this.totalPrice()),
      this.cartItems.map((item) => new OrderItem(item))
    );
    purchase.shippingAddress = toAddress(value.shippingAddress);
    purchase.billingAddress = toAddress(billingAddr);
    purchase.order = new Order(this.totalQuantity(), this.totalPrice());
    purchase.orderItems = this.cartItems.map((item) => new OrderItem(item));

    this.http.post(this.purchaseUrl, purchase).subscribe({
      next: (response: any) => {
        alert('Order placed successfully' + JSON.stringify(response.orderTrackingNumber));
        this.orderPlaced.set(true);
      },
      error: (err) => console.error('Order failed', err),
    });
  }

  /** Submit marks every field touched; wait for the errors to render, then focus the first one. */
  private focusFirstInvalidField() {
    afterNextRender(
      () =>
        this.host.nativeElement
          .querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus(),
      { injector: this.injector },
    );
  }
}
