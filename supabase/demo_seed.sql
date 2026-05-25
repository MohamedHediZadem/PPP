-- Database seed data
-- Initialize core institutions and KPI metrics
-- Insert core institutions if they don't exist
INSERT INTO institutions (id, organization_id, name, code, city, is_active)
VALUES 
  ('11111111-1111-1111-1111-111111111111', (SELECT id FROM organization LIMIT 1), 'Institut National des Sciences Appliquées', 'INSAT', 'Tunis', true),
  ('22222222-2222-2222-2222-222222222222', (SELECT id FROM organization LIMIT 1), 'Faculté des Sciences', 'FST', 'Tunis', true),
  ('33333333-3333-3333-3333-333333333333', (SELECT id FROM organization LIMIT 1), 'Ecole Supérieure des Communications', 'SUPCOM', 'Ariana', true)
ON CONFLICT (code) DO NOTHING;

-- Insert initial KPI Snapshots
INSERT INTO kpi_snapshots (institution_id, domain, period_type, period_start, period_end, metrics)
VALUES
  -- INSAT Data
  (
    (SELECT id FROM institutions WHERE code = 'INSAT'),
    'academic', 'annual', '2023-09-01', '2024-06-30',
    '{"success_rate": 85.2, "dropout_rate": 5.1, "total_students": 2500}'::jsonb
  ),
  (
    (SELECT id FROM institutions WHERE code = 'INSAT'),
    'finance', 'annual', '2024-01-01', '2024-12-31',
    '{"execution_rate": 78.4, "total_allocated": 1500000, "total_consumed": 1176000}'::jsonb
  ),
  -- FST Data
  (
    (SELECT id FROM institutions WHERE code = 'FST'),
    'academic', 'annual', '2023-09-01', '2024-06-30',
    '{"success_rate": 72.1, "dropout_rate": 12.3, "total_students": 5400}'::jsonb
  ),
  (
    (SELECT id FROM institutions WHERE code = 'FST'),
    'finance', 'annual', '2024-01-01', '2024-12-31',
    '{"execution_rate": 92.1, "total_allocated": 2100000, "total_consumed": 1934100}'::jsonb
  ),
  -- SUPCOM Data
  (
    (SELECT id FROM institutions WHERE code = 'SUPCOM'),
    'academic', 'annual', '2023-09-01', '2024-06-30',
    '{"success_rate": 91.5, "dropout_rate": 2.1, "total_students": 1200}'::jsonb
  ),
  (
    (SELECT id FROM institutions WHERE code = 'SUPCOM'),
    'finance', 'annual', '2024-01-01', '2024-12-31',
    '{"execution_rate": 65.0, "total_allocated": 850000, "total_consumed": 552500}'::jsonb
  )
ON CONFLICT (institution_id, domain, period_type, period_start) DO NOTHING;

-- Trigger standard system alerts
INSERT INTO alerts (organization_id, institution_id, kpi_domain, kpi_key, severity, message)
VALUES
  (
    (SELECT id FROM organization LIMIT 1),
    (SELECT id FROM institutions WHERE code = 'SUPCOM'),
    'finance', 'execution_rate', 'high', 'Sous-exécution budgétaire critique détectée (65%)'
  ),
  (
    (SELECT id FROM organization LIMIT 1),
    (SELECT id FROM institutions WHERE code = 'FST'),
    'academic', 'dropout_rate', 'medium', 'Hausse du taux d''abandon en 1ère année (12.3%)'
  );
