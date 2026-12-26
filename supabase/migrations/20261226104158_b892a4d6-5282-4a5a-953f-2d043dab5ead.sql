ALTER POLICY "Users read own notifications" ON public.notifications USING (
  user_id = auth.uid() AND CASE
    WHEN type LIKE 'admin_%' OR link LIKE '/admin%' THEN public.has_role(auth.uid(), 'admin')
    WHEN link LIKE '/painel%' THEN public.is_restaurant_staff(auth.uid(), restaurant_id)
    WHEN type LIKE 'delivery_%' THEN public.has_role(auth.uid(), 'courier')
    ELSE true END
);
ALTER POLICY "Users mark own notifications read" ON public.notifications USING (
  user_id = auth.uid() AND CASE
    WHEN type LIKE 'admin_%' OR link LIKE '/admin%' THEN public.has_role(auth.uid(), 'admin')
    WHEN link LIKE '/painel%' THEN public.is_restaurant_staff(auth.uid(), restaurant_id)
    WHEN type LIKE 'delivery_%' THEN public.has_role(auth.uid(), 'courier')
    ELSE true END
) WITH CHECK (
  user_id = auth.uid() AND CASE
    WHEN type LIKE 'admin_%' OR link LIKE '/admin%' THEN public.has_role(auth.uid(), 'admin')
    WHEN link LIKE '/painel%' THEN public.is_restaurant_staff(auth.uid(), restaurant_id)
    WHEN type LIKE 'delivery_%' THEN public.has_role(auth.uid(), 'courier')
    ELSE true END
);