-- Where do customers stop on /order, and on which device?
--
-- One row per checkout visit, written only by the checkout-session function
-- (service role). No names, phones, addresses, IP or card details: just the
-- device type, the wallet button that was offered, and the steps reached.
--   steps      {"opened":0,"details_started":4200,...} milliseconds after opening
--   last_step  the last thing the customer did
--   order_id   set once the customer has typed a phone number (to see who paid)
CREATE TABLE IF NOT EXISTS public.checkout_visits (
  id uuid PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  os text NOT NULL,
  browser text NOT NULL,
  wallet text,
  language text,
  country text,
  steps jsonb NOT NULL DEFAULT '{}'::jsonb,
  last_step text NOT NULL,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS checkout_visits_created_at_idx ON public.checkout_visits (created_at DESC);

ALTER TABLE public.checkout_visits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.checkout_visits FROM anon, authenticated;
GRANT SELECT ON public.checkout_visits TO authenticated;

DROP POLICY IF EXISTS "Admins can read checkout visits" ON public.checkout_visits;
CREATE POLICY "Admins can read checkout visits"
  ON public.checkout_visits FOR SELECT TO authenticated
  USING (current_user_has_role('admin'::app_role));
