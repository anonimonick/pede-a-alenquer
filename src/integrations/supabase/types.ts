export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity: string
          entity_id: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity: string
          entity_id?: string | null
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity?: string
          entity_id?: string | null
          id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name: string
          restaurant_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          restaurant_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          restaurant_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_addresses: {
        Row: {
          cep: string | null
          city: string
          complement: string | null
          created_at: string
          id: string
          instructions: string | null
          is_default: boolean
          label: string
          neighborhood: string
          number: string
          phone: string
          recipient_name: string
          reference: string | null
          state: string
          street: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cep?: string | null
          city?: string
          complement?: string | null
          created_at?: string
          id?: string
          instructions?: string | null
          is_default?: boolean
          label?: string
          neighborhood: string
          number: string
          phone: string
          recipient_name: string
          reference?: string | null
          state?: string
          street: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cep?: string | null
          city?: string
          complement?: string | null
          created_at?: string
          id?: string
          instructions?: string | null
          is_default?: boolean
          label?: string
          neighborhood?: string
          number?: string
          phone?: string
          recipient_name?: string
          reference?: string | null
          state?: string
          street?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_favorites: {
        Row: {
          created_at: string
          restaurant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          restaurant_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          restaurant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_favorites_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          event_key: string
          id: string
          link: string | null
          message: string
          order_id: string | null
          read_at: string | null
          restaurant_id: string | null
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_key: string
          id?: string
          link?: string | null
          message: string
          order_id?: string | null
          read_at?: string | null
          restaurant_id?: string | null
          title: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_key?: string
          id?: string
          link?: string | null
          message?: string
          order_id?: string | null
          read_at?: string | null
          restaurant_id?: string | null
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          extras: NonNullable<Json>
          id: string
          line_total: number
          notes: string | null
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          extras?: NonNullable<Json>
          id?: string
          line_total: number
          notes?: string | null
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          unit_price: number
        }
        Update: {
          created_at?: string
          extras?: NonNullable<Json>
          id?: string
          line_total?: number
          notes?: string | null
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_payment_attempts: {
        Row: {
          amount_cents: number
          asaas_customer_id: string | null
          asaas_payment_id: string | null
          created_at: string
          creation_started_at: string | null
          environment: string
          id: string
          last_checked_at: string | null
          lease_id: string | null
          locked_until: string | null
          order_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          asaas_customer_id?: string | null
          asaas_payment_id?: string | null
          created_at?: string
          creation_started_at?: string | null
          environment?: string
          id?: string
          last_checked_at?: string | null
          lease_id?: string | null
          locked_until?: string | null
          order_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          asaas_customer_id?: string | null
          asaas_payment_id?: string | null
          created_at?: string
          creation_started_at?: string | null
          environment?: string
          id?: string
          last_checked_at?: string | null
          lease_id?: string | null
          locked_until?: string | null
          order_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_payment_attempts_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          accepted_at: string | null
          address_id: string | null
          change_for: number | null
          client_request_id: string | null
          code: string
          courier_id: string | null
          created_at: string
          customer_id: string
          customer_name: string
          customer_phone: string
          delivery_address: Json | null
          delivery_fee: number
          discount: number
          fulfillment: Database["public"]["Enums"]["fulfillment_mode"]
          id: string
          notes: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          rejection_reason: string | null
          restaurant_id: string
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          address_id?: string | null
          change_for?: number | null
          client_request_id?: string | null
          code: string
          courier_id?: string | null
          created_at?: string
          customer_id: string
          customer_name: string
          customer_phone: string
          delivery_address?: Json | null
          delivery_fee?: number
          discount?: number
          fulfillment?: Database["public"]["Enums"]["fulfillment_mode"]
          id?: string
          notes?: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status?: Database["public"]["Enums"]["payment_status"]
          rejection_reason?: string | null
          restaurant_id: string
          status?: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          address_id?: string | null
          change_for?: number | null
          client_request_id?: string | null
          code?: string
          courier_id?: string | null
          created_at?: string
          customer_id?: string
          customer_name?: string
          customer_phone?: string
          delivery_address?: Json | null
          delivery_fee?: number
          discount?: number
          fulfillment?: Database["public"]["Enums"]["fulfillment_mode"]
          id?: string
          notes?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"]
          payment_status?: Database["public"]["Enums"]["payment_status"]
          rejection_reason?: string | null
          restaurant_id?: string
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "customer_addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_courier_id_fkey"
            columns: ["courier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_settings: {
        Row: {
          created_at: string
          key: string
          label: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          label: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          key?: string
          label?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      products: {
        Row: {
          category_id: string | null
          created_at: string
          demo_id: number | null
          description: string | null
          id: string
          image_url: string | null
          is_available: boolean
          is_popular: boolean
          name: string
          option_groups: NonNullable<Json>
          price: number
          restaurant_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          demo_id?: number | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_popular?: boolean
          name: string
          option_groups?: NonNullable<Json>
          price: number
          restaurant_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          demo_id?: number | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_popular?: boolean
          name?: string
          option_groups?: NonNullable<Json>
          price?: number
          restaurant_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_restaurant_id_fkey"
            columns: ["category_id", "restaurant_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id", "restaurant_id"]
          },
          {
            foreignKeyName: "products_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_used_at: string | null
          p256dh: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_used_at?: string | null
          p256dh: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_used_at?: string | null
          p256dh?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_staff: {
        Row: {
          created_at: string
          id: string
          restaurant_id: string
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          restaurant_id: string
          role?: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          restaurant_id?: string
          role?: Database["public"]["Enums"]["staff_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_staff_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_staff_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          address: string | null
          approved_at: string | null
          cover_url: string | null
          created_at: string
          cuisine: string | null
          delivery_fee: number
          delivery_time: string | null
          demo_id: number | null
          description: string | null
          home_filter: string | null
          hours_label: string | null
          id: string
          is_active: boolean
          is_open: boolean
          logo_url: string | null
          minimum_order: number
          name: string
          opening_hours: NonNullable<Json>
          phone: string | null
          rating: number | null
          review_count: number
          slug: string
          suspended_at: string | null
          suspension_reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          approved_at?: string | null
          cover_url?: string | null
          created_at?: string
          cuisine?: string | null
          delivery_fee?: number
          delivery_time?: string | null
          demo_id?: number | null
          description?: string | null
          home_filter?: string | null
          hours_label?: string | null
          id?: string
          is_active?: boolean
          is_open?: boolean
          logo_url?: string | null
          minimum_order?: number
          name: string
          opening_hours?: NonNullable<Json>
          phone?: string | null
          rating?: number | null
          review_count?: number
          slug: string
          suspended_at?: string | null
          suspension_reason?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          approved_at?: string | null
          cover_url?: string | null
          created_at?: string
          cuisine?: string | null
          delivery_fee?: number
          delivery_time?: string | null
          demo_id?: number | null
          description?: string | null
          home_filter?: string | null
          hours_label?: string | null
          id?: string
          is_active?: boolean
          is_open?: boolean
          logo_url?: string | null
          minimum_order?: number
          name?: string
          opening_hours?: NonNullable<Json>
          phone?: string | null
          rating?: number | null
          review_count?: number
          slug?: string
          suspended_at?: string | null
          suspension_reason?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_dashboard: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_link_staff: {
        Args: {
          _email: string
          _restaurant_id: string
          _role: Database["public"]["Enums"]["staff_role"]
        }
        Returns: string
      }
      admin_list_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string
          roles: Database["public"]["Enums"]["app_role"][]
          staff: Json
        }[]
      }
      admin_order_action: {
        Args: { _action: string; _order_id: string; _reason?: string }
        Returns: {
          accepted_at: string | null
          address_id: string | null
          change_for: number | null
          client_request_id: string | null
          code: string
          courier_id: string | null
          created_at: string
          customer_id: string
          customer_name: string
          customer_phone: string
          delivery_address: Json | null
          delivery_fee: number
          discount: number
          fulfillment: Database["public"]["Enums"]["fulfillment_mode"]
          id: string
          notes: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          rejection_reason: string | null
          restaurant_id: string
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_restaurant_status: {
        Args: { _action: string; _reason?: string; _restaurant_id: string }
        Returns: {
          address: string | null
          approved_at: string | null
          cover_url: string | null
          created_at: string
          cuisine: string | null
          delivery_fee: number
          delivery_time: string | null
          demo_id: number | null
          description: string | null
          home_filter: string | null
          hours_label: string | null
          id: string
          is_active: boolean
          is_open: boolean
          logo_url: string | null
          minimum_order: number
          name: string
          opening_hours: NonNullable<Json>
          phone: string | null
          rating: number | null
          review_count: number
          slug: string
          suspended_at: string | null
          suspension_reason: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "restaurants"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_set_user_role: {
        Args: {
          _grant: boolean
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      admin_unlink_staff: { Args: { _link_id: string }; Returns: undefined }
      assign_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: undefined
      }
      claim_sandbox_pix: {
        Args: { _checking?: boolean; _order_id: string; _user_id: string }
        Returns: Json
      }
      confirm_sandbox_pix: {
        Args: {
          _amount: number
          _id: string
          _payment: string
          _reference: string
          _status: string
        }
        Returns: {
          amount_cents: number
          asaas_customer_id: string | null
          asaas_payment_id: string | null
          created_at: string
          creation_started_at: string | null
          environment: string
          id: string
          last_checked_at: string | null
          lease_id: string | null
          locked_until: string | null
          order_id: string
          status: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "order_payment_attempts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      emit_notification: {
        Args: {
          _event_key: string
          _link?: string
          _message: string
          _order_id?: string
          _restaurant_id?: string
          _title: string
          _type: string
          _user_id: string
        }
        Returns: undefined
      }
      finish_sandbox_pix: {
        Args: {
          _customer: string
          _id: string
          _lease: string
          _payment: string
          _status: string
        }
        Returns: {
          amount_cents: number
          asaas_customer_id: string | null
          asaas_payment_id: string | null
          created_at: string
          creation_started_at: string | null
          environment: string
          id: string
          last_checked_at: string | null
          lease_id: string | null
          locked_until: string | null
          order_id: string
          status: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "order_payment_attempts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_restaurant_manager: {
        Args: { _restaurant_id: string; _user_id: string }
        Returns: boolean
      }
      is_restaurant_staff: {
        Args: { _restaurant_id: string; _user_id: string }
        Returns: boolean
      }
      mark_sandbox_pix_post: {
        Args: { _id: string; _lease: string }
        Returns: boolean
      }
      place_order: {
        Args: {
          _address_id?: string
          _change_for?: number
          _fulfillment?: Database["public"]["Enums"]["fulfillment_mode"]
          _items: Json
          _notes?: string
          _payment_method: Database["public"]["Enums"]["payment_method"]
          _restaurant_id: string
        }
        Returns: {
          accepted_at: string | null
          address_id: string | null
          change_for: number | null
          client_request_id: string | null
          code: string
          courier_id: string | null
          created_at: string
          customer_id: string
          customer_name: string
          customer_phone: string
          delivery_address: Json | null
          delivery_fee: number
          discount: number
          fulfillment: Database["public"]["Enums"]["fulfillment_mode"]
          id: string
          notes: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          rejection_reason: string | null
          restaurant_id: string
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      place_order_v2: {
        Args: {
          _address: Json
          _change_for: number
          _coupon: string
          _customer_name: string
          _customer_phone: string
          _fulfillment: Database["public"]["Enums"]["fulfillment_mode"]
          _items: Json
          _notes: string
          _payment_method: Database["public"]["Enums"]["payment_method"]
          _restaurant_id: string
        }
        Returns: {
          accepted_at: string | null
          address_id: string | null
          change_for: number | null
          client_request_id: string | null
          code: string
          courier_id: string | null
          created_at: string
          customer_id: string
          customer_name: string
          customer_phone: string
          delivery_address: Json | null
          delivery_fee: number
          discount: number
          fulfillment: Database["public"]["Enums"]["fulfillment_mode"]
          id: string
          notes: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          rejection_reason: string | null
          restaurant_id: string
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      place_order_v3: {
        Args: {
          _address: Json
          _address_id: string
          _change_for: number
          _coupon: string
          _customer_name: string
          _customer_phone: string
          _fulfillment: Database["public"]["Enums"]["fulfillment_mode"]
          _items: Json
          _notes: string
          _payment_method: Database["public"]["Enums"]["payment_method"]
          _request_id: string
          _restaurant_id: string
        }
        Returns: {
          accepted_at: string | null
          address_id: string | null
          change_for: number | null
          client_request_id: string | null
          code: string
          courier_id: string | null
          created_at: string
          customer_id: string
          customer_name: string
          customer_phone: string
          delivery_address: Json | null
          delivery_fee: number
          discount: number
          fulfillment: Database["public"]["Enums"]["fulfillment_mode"]
          id: string
          notes: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          rejection_reason: string | null
          restaurant_id: string
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      require_admin: { Args: Record<PropertyKey, never>; Returns: undefined }
      restaurant_order_action: {
        Args: { _action: string; _order_id: string; _reason?: string }
        Returns: {
          accepted_at: string | null
          address_id: string | null
          change_for: number | null
          client_request_id: string | null
          code: string
          courier_id: string | null
          created_at: string
          customer_id: string
          customer_name: string
          customer_phone: string
          delivery_address: Json | null
          delivery_fee: number
          discount: number
          fulfillment: Database["public"]["Enums"]["fulfillment_mode"]
          id: string
          notes: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          rejection_reason: string | null
          restaurant_id: string
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role: "customer" | "restaurant_owner" | "courier" | "admin"
      fulfillment_mode: "delivery" | "pickup"
      order_status:
        | "received"
        | "preparing"
        | "ready"
        | "out_for_delivery"
        | "delivered"
        | "cancelled"
      payment_method: "pix" | "credit_card" | "debit_card" | "cash"
      payment_status: "pending" | "paid" | "refunded" | "failed"
      staff_role: "owner" | "manager" | "attendant"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["customer", "restaurant_owner", "courier", "admin"],
      fulfillment_mode: ["delivery", "pickup"],
      order_status: [
        "received",
        "preparing",
        "ready",
        "out_for_delivery",
        "delivered",
        "cancelled",
      ],
      payment_method: ["pix", "credit_card", "debit_card", "cash"],
      payment_status: ["pending", "paid", "refunded", "failed"],
      staff_role: ["owner", "manager", "attendant"],
    },
  },
} as const
