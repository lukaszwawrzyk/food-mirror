import { ApiError } from "../../../../shared/errors/ApiError";

export type ProductDuplicateConflict = {
  productId: string;
};

export const extractProductDuplicateConflict = (
  error: ApiError
): ProductDuplicateConflict | null => {
  if (error.status !== 409 || error.messageKey !== "products.duplicate_name") {
    return null;
  }

  // The product ID is passed as a named parameter in the error response
  const productId = error.messageParams?.["product_id"];

  if (typeof productId === "string" && productId.length > 0) {
    return {
      productId,
    };
  }

  return null;
};
