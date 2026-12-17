"use client";

// The studio's shipping tools (supabase/functions/shipping): only the emails
// in that function's ADMIN_EMAILS secret get anything back.

import { functionError, supabase } from "./account";
import type { OrderRow } from "./orders";

async function shipping<T>(body: Record<string, unknown>, fallback: string): Promise<T> {
  const { data, error } = await supabase().functions.invoke("shipping", { body });
  if (error) throw new Error(await functionError(error, fallback));
  return data as T;
}

/** Whether the signed-in customer is the studio (shows the Studio tab). False if the function isn't there yet. */
export async function isStudio(): Promise<boolean> {
  try {
    return (await shipping<{ admin: boolean }>({ action: "whoami" }, "")).admin === true;
  } catch {
    return false;
  }
}

export const listPaidOrders = () => shipping<{ orders: OrderRow[]; connected: boolean }>({ action: "list" }, "Couldn’t load the orders.");

export type Parcel = { weight: number; length: number; breadth: number; height: number };

/** Creates (or finishes creating) the shipment: courier, tracking number, pickup and label. */
export const createShipment = (orderId: number, parcel: Parcel) =>
  shipping<{ order: OrderRow; note?: string }>({ action: "create", orderId, ...parcel }, "Couldn’t create the shipment.");

export const refreshLabel = (orderId: number) => shipping<{ order: OrderRow }>({ action: "label", orderId }, "Couldn’t get the label.");
