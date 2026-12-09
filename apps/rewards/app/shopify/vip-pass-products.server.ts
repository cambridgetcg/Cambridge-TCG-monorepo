import type { Decimal } from "decimal.js";
import { Money, roundMoney } from "~/lib/money";
import { askShopify } from "./ask.server";
import {
  type GraphqlClient,
  RewardsVipPassProductCreate,
  RewardsVipPassProductUpdate,
  RewardsVipPassVariantsUpdate,
} from "./graphql";

/**
 * Shopify Products API adapter for Sprint 1 Paid VIP Pass Products (`write_products`).
 */

const PRODUCT_TIMEOUT_MS = 10_000;

type Rec = Record<string, unknown>;
const asRecord = (v: unknown): Rec | null => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Rec) : null);

function firstUserError(payload: Rec | null): string | null {
  const errors = payload?.userErrors;
  if (!Array.isArray(errors) || errors.length === 0) return null;
  const first = asRecord(errors[0]);
  return typeof first?.message === "string" ? first.message : "Shopify rejected the product request";
}

/**
 * Create a non-physical Paid VIP Pass product in Shopify and configure its price.
 */
export async function createShopifyVipPassProduct(
  admin: GraphqlClient,
  input: {
    title: string;
    price: Decimal | string;
    currency: string;
    descriptionHtml?: string;
  },
): Promise<{ externalProductId: string; externalVariantId: string; productHandle: string }> {
  const createdBody = asRecord(
    await askShopify(
      admin,
      RewardsVipPassProductCreate,
      {
        product: {
          title: input.title.trim(),
          productType: "VIP Membership Pass",
          status: "ACTIVE",
          tags: ["rewardspro-vip-pass"],
          ...(input.descriptionHtml ? { descriptionHtml: input.descriptionHtml } : {}),
        },
      },
      PRODUCT_TIMEOUT_MS,
    ),
  );
  if (createdBody?.errors) throw new Error("Shopify rejected productCreate with GraphQL errors");
  const createPayload = asRecord(asRecord(createdBody?.data)?.productCreate);
  const createErr = firstUserError(createPayload);
  if (createErr) throw new Error(`Shopify refused creating VIP Pass product: ${createErr}`);

  const product = asRecord(createPayload?.product);
  const externalProductId = product?.id;
  const productHandle = product?.handle;
  const variantNodes = asRecord(product?.variants)?.nodes;
  const externalVariantId = Array.isArray(variantNodes) ? asRecord(variantNodes[0])?.id : null;
  if (
    typeof externalProductId !== "string" ||
    typeof productHandle !== "string" ||
    typeof externalVariantId !== "string"
  ) {
    throw new Error("Shopify answered productCreate without product id, handle, or default variant id");
  }

  const formattedPrice = roundMoney(new Money(input.price), input.currency).toFixed(2);
  const variantBody = asRecord(
    await askShopify(
      admin,
      RewardsVipPassVariantsUpdate,
      {
        productId: externalProductId,
        variants: [
          {
            id: externalVariantId,
            price: formattedPrice,
            inventoryItem: { requiresShipping: false, tracked: false },
          },
        ],
      },
      PRODUCT_TIMEOUT_MS,
    ),
  );
  if (variantBody?.errors) throw new Error("Shopify rejected productVariantsBulkUpdate with GraphQL errors");
  const variantPayload = asRecord(asRecord(variantBody?.data)?.productVariantsBulkUpdate);
  const variantErr = firstUserError(variantPayload);
  if (variantErr) throw new Error(`Shopify refused setting VIP Pass price: ${variantErr}`);

  return { externalProductId, externalVariantId, productHandle };
}

/**
 * Activate or archive an existing Paid VIP Pass product in Shopify.
 */
export async function setShopifyVipPassProductStatus(
  admin: GraphqlClient,
  externalProductId: string,
  active: boolean,
): Promise<void> {
  const body = asRecord(
    await askShopify(
      admin,
      RewardsVipPassProductUpdate,
      {
        product: {
          id: externalProductId,
          status: active ? "ACTIVE" : "ARCHIVED",
        },
      },
      PRODUCT_TIMEOUT_MS,
    ),
  );
  if (body?.errors) throw new Error("Shopify rejected productUpdate with GraphQL errors");
  const payload = asRecord(asRecord(body?.data)?.productUpdate);
  const err = firstUserError(payload);
  if (err) throw new Error(`Shopify refused updating VIP Pass product status: ${err}`);
}
