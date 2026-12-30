DROP POLICY IF EXISTS "Anyone views product images" ON storage.objects;

CREATE POLICY "Managers view product images"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    AND (
      public.is_restaurant_manager(auth.uid(), ((storage.foldername(name))[1])::uuid)
      OR public.has_role(auth.uid(), 'admin')
    )
  );