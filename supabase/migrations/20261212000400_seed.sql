-- =====================================================================
-- 4. Données initiales : administrateurs et informations légales connues.
-- IF, patente, CNSS et RIB restent vides : à compléter dans Paramètres.
-- =====================================================================

insert into public.admin_users (email, role) values
  ('mohammed.loukili@lyrtech.ma', 'admin'),
  ('chihab@ekwip.ma', 'admin')
on conflict (email) do nothing;

insert into public.company_settings (
  id, legal_name, legal_form, share_capital_cents, address_line1, address_line2, city, country,
  ice, rc_number, rc_court, email, phone, website,
  quote_validity_days, invoice_due_days
) values (
  true, 'LYRTECH', 'SARL à associé unique', 10000000, 'Lotissement Kobi N° 27', 'Dar Bouazza', 'Casablanca', 'Maroc',
  '002899604000071', '516415', 'Tribunal de commerce de Casablanca', 'contact@lyrtech.ma', '+212 6 61 78 26 72', 'www.lyrtech.ma',
  30, 30
)
on conflict (id) do nothing;
