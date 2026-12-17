-- The payment Edge Functions (pay-order, confirm-payment) work as the
-- service_role. This project doesn't grant new tables to it by default, so
-- they couldn't read the order being paid ("We couldn't find that order").
-- They read an order and record its Razorpay ids and paid status: nothing more.
grant select, update on store_orders to service_role;
