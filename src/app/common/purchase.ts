import { Customer } from "./customer";
import { Address } from "./address";
import { Order } from "./order";
import { OrderItem } from "./order-item";



export class Purchase {
    customer: Customer;
    shippingAddress: Address
    billingAddress: Address;
    order: Order;
    orderItems: OrderItem[];

    constructor(
        theCustomer: Customer,
        theShippingAddress: Address,
        theBillingAddress: Address,
        theOrder: Order,
        theOrderItems: OrderItem[]
    ) {
        this.customer = theCustomer;
        this.shippingAddress = theShippingAddress;
        this.billingAddress = theBillingAddress;
        this.order = theOrder;
        this.orderItems = theOrderItems;
    }

}
