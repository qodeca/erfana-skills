# Design: product reviews

Status: proposed
Owner: catalogue team

## Context

Shoppers ask for reviews on product pages. Product wants signed-in customers who bought an item to leave a 1–5 star rating and a short text, shown on the product page with the author's display name.

## Decision

Store reviews in a new `reviews` table. Copy the author's display name into the review when it is written, so a later name change does not rewrite old reviews (the moderation team asked for this, to keep the record as it was published).

Display names are already cut to 64 characters when a profile is saved, so `reviews.author_name` is `VARCHAR(64)` and the copy never needs trimming.

## Data model

```sql
CREATE TABLE reviews (
  id           BIGSERIAL PRIMARY KEY,
  product_id   BIGINT NOT NULL REFERENCES products(id),
  customer_id  BIGINT NOT NULL REFERENCES customers(id),
  author_name  VARCHAR(64) NOT NULL,
  rating       SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body         VARCHAR(2000) NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'published', 'rejected')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (product_id, customer_id)
);
CREATE INDEX reviews_product_published_idx ON reviews(product_id) WHERE status = 'published';
```

One review per customer per product; editing replaces the text and sends it back to `pending`.

## API

| Method and path | Who | Result |
|---|---|---|
| `POST /api/products/{id}/reviews` | signed-in customer who has a delivered order with this product | 201, review in `pending` |
| `PUT /api/products/{id}/reviews/mine` | the author | 200, back to `pending` |
| `GET /api/products/{id}/reviews?cursor=` | anyone | 200, published reviews, 20 per page, newest first |
| `POST /api/admin/reviews/{id}/decision` | moderator | 200, `published` or `rejected` |

`POST` returns 403 when the customer has no delivered order with the product and 409 when a review already exists. The body is limited to 2,000 characters and rejected with 422 when longer; it is not cut silently.

## Write path

1. Check the purchase (`orders` joined with `order_items`, status `delivered`).
2. Read the customer's profile and take `display_name` as it is.
3. Insert the review with `author_name = display_name`.

## Moderation

Every review starts as `pending`. Moderators clear the queue twice a day; the product page shows only `published` reviews. We do not show "pending" counts to shoppers.

## Failure handling

- Insert fails: return 500 with a request id; nothing is partly written because the insert is a single statement.
- Duplicate submit (double click): the unique constraint returns 409, which the client treats as success.

## Rollout

Behind the flag `product_reviews`. Internal staff first for one week, then all customers. Rollback: turn the flag off; the table stays.

## Out of scope

Photos in reviews, helpful-vote counts, replies from the shop.
