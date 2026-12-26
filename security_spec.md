# Dish2Cart Security Specification (Phase 0)

## 1. Data Invariants
1. Shoppers may read `/products` and `/categories` publicly, but only verified admins can create, update, or delete catalogue items and categories.
2. User PII (`email`, `phone`, `address`, `pincode`) is isolated in `/users/{userId}/private/profile` and readable/writable only by the owning user or an admin.
3. Cart items in `/users/{userId}/cart/{itemId}` strictly belong to `userId == request.auth.uid` and enforce `uid == request.auth.uid`, valid `productId`, and `quantity >= 1 && quantity <= 99`.
4. Orders in `/orders/{orderId}` can only be created by a verified signed-in user for themselves (`userId == request.auth.uid`) with initial `status == 'placed'`, server timestamps (`request.time`), and non-empty `items` (`<= 50`).
5. Shoppers can only cancel their own `'placed'` orders (`affectedKeys().hasOnly(['status', 'updatedAt'])`); once an order reaches `'delivered'` or `'cancelled'`, non-admins cannot mutate it.
6. Only verified admins (including bootstrapped admin email with `email_verified == true` or `/admins/{uid}`) can mutate `/products`, `/categories`, `/admins`, or update order fulfillment status.

## 2. The "Dirty Dozen" Payloads
1. Unauthenticated create on `/products/prod_1` -> `PERMISSION_DENIED`
2. Non-admin verified user updating price on `/products/prod_1` -> `PERMISSION_DENIED`
3. Shadow field injection (`isFeaturedAdmin: true`) on `/orders/ord_1` -> `PERMISSION_DENIED`
4. Identity spoofing (`userId: "victim_uid"`) when creating `/orders/ord_2` -> `PERMISSION_DENIED`
5. State shortcutting (`status: "delivered"`) on `/orders/ord_3` create -> `PERMISSION_DENIED`
6. Non-admin reading another user's `/users/other_uid/private/profile` -> `PERMISSION_DENIED`
7. Non-admin querying all `/orders` without `userId == request.auth.uid` -> `PERMISSION_DENIED`
8. Unverified email spoofing admin email (`email_verified: false`) -> `PERMISSION_DENIED`
9. Client timestamp forgery (`createdAt: <past>`) on `/orders/ord_4` -> `PERMISSION_DENIED`
10. Oversized ID poisoning (`150`-char ID) on `/users/{uid}/cart/{badId}` -> `PERMISSION_DENIED`
11. Negative or zero quantity (`quantity: 0` or `quantity: 500`) in `/users/{uid}/cart/item1` -> `PERMISSION_DENIED`
12. Mutating a terminal `'delivered'` order as non-admin -> `PERMISSION_DENIED`
