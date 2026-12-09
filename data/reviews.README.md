# Customer reviews on product pages

`data/reviews.json` holds the genuine client reviews shown on product pages.
**It ships empty.** Add only real reviews, taken from a client's own words
(for example an email), and only with the client's permission to publish.

## Format

```json
{
  "reviews": [
    {
      "product": "atelier-woven-tote",
      "credit": "Director of Rooms, luxury resort, Hawaii",
      "date": "2026-11-12",
      "text": "The review, in the client's words.",
      "rating": 5
    }
  ]
}
```

| Field | Rule |
| --- | --- |
| `product` | The product slug, exactly as in the product URL `/products/<category>/<slug>/` (for example `atelier-woven-tote`). Must be a product that has a page. |
| `credit` | How the reviewer is credited, with no personal name needed, e.g. role, property type, region. Under 100 characters. |
| `date` | The date of the review, `YYYY-MM-DD`. |
| `text` | The review text. A blank line starts a new paragraph. |
| `rating` | A whole number from 1 to 5, as given by the client. |

The build validates the file before writing anything. A malformed entry (bad
rating, unknown or parked product, missing or unknown field, bad date, invalid
JSON) fails the build with a message naming the entry and the problem.

## Adding a review from a client email

1. Confirm the email is from a real client about that product, and that the
   client agreed to have it published.
2. Find the product slug in the product page URL.
3. Write a credit that identifies the reviewer without naming them, e.g.
   "Director of Rooms, luxury resort, Hawaii".
4. Use the date of the email as `date`.
5. Copy the client's words into `text`. Fix only obvious typos; never change
   the meaning, and never write a review on a client's behalf.
6. Use the rating the client gave. If the email gives no rating, do not add
   the entry as a rated review.
7. Add the entry to the `reviews` array, run `npm test`, and open a PR to
   `dev` for the normal pre-release QA.

## What the site does with it

- A product with at least one review shows a "Client reviews" section before
  "More from <category>": the average (rounded to one decimal), the count,
  and each review with its rating, text, credit and date, newest first.
- The same values are added to that page's Product JSON-LD as `review` and
  `aggregateRating` (`bestRating` 5). The reviewer credit is marked up as an
  `Organization`, because a role-based credit is not a person's name.
- A product with no reviews is unchanged: nothing is rendered and its JSON-LD
  is exactly as before. Reviews are never added to Organization schema.
