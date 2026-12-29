export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "ai_logs": {
                  Row: {
                    "created_at": string,"feature": string,"id": string,"latency_ms": number | null,"model": string,"success": boolean,"user_edited": boolean | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"feature": string,"id"?: string,"latency_ms"?: number | null,"model": string,"success": boolean,"user_edited"?: boolean | null,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"feature"?: string,"id"?: string,"latency_ms"?: number | null,"model"?: string,"success"?: boolean,"user_edited"?: boolean | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"categories": {
                  Row: {
                    "id": string,"kind": string,"name": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"kind": string,"name": string,"user_id"?: string
                  }
                  Update: {
                    "id"?: string,"kind"?: string,"name"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"category_budgets": {
                  Row: {
                    "category_id": string,"created_at": string,"id": string,"limit_amount": number,"month": number,"user_id": string,"year": number
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"created_at"?: string,"id"?: string,"limit_amount": number,"month": number,"user_id"?: string,"year": number
                  }
                  Update: {
                    "category_id"?: string,"created_at"?: string,"id"?: string,"limit_amount"?: number,"month"?: number,"user_id"?: string,"year"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "category_budgets_category_id_user_id_fkey"
      columns: ["category_id","user_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"receipts": {
                  Row: {
                    "created_at": string,"extraction": Json | null,"id": string,"status": string,"storage_path": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"extraction"?: Json | null,"id"?: string,"status"?: string,"storage_path": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"extraction"?: Json | null,"id"?: string,"status"?: string,"storage_path"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"transaction_items": {
                  Row: {
                    "category_id": string | null,"id": string,"line_total": number,"name": string,"qty": number,"transaction_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id"?: string | null,"id"?: string,"line_total": number,"name": string,"qty"?: number,"transaction_id": string,"user_id"?: string
                  }
                  Update: {
                    "category_id"?: string | null,"id"?: string,"line_total"?: number,"name"?: string,"qty"?: number,"transaction_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transaction_items_category_id_user_id_fkey"
      columns: ["category_id","user_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "transaction_items_transaction_id_user_id_fkey"
      columns: ["transaction_id","user_id"]
isOneToOne: false
      referencedRelation: "transactions"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"transactions": {
                  Row: {
                    "amount": number,"id": string,"idempotency_key": string | null,"import_hash": string | null,"merchant": string | null,"occurred_at": string,"receipt_id": string | null,"source": string,"to_wallet_id": string | null,"type": string,"user_id": string,"wallet_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"id"?: string,"idempotency_key"?: string | null,"import_hash"?: string | null,"merchant"?: string | null,"occurred_at"?: string,"receipt_id"?: string | null,"source"?: string,"to_wallet_id"?: string | null,"type": string,"user_id"?: string,"wallet_id": string
                  }
                  Update: {
                    "amount"?: number,"id"?: string,"idempotency_key"?: string | null,"import_hash"?: string | null,"merchant"?: string | null,"occurred_at"?: string,"receipt_id"?: string | null,"source"?: string,"to_wallet_id"?: string | null,"type"?: string,"user_id"?: string,"wallet_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transactions_receipt_id_user_id_fkey"
      columns: ["receipt_id","user_id"]
isOneToOne: false
      referencedRelation: "receipts"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "transactions_to_wallet_id_user_id_fkey"
      columns: ["to_wallet_id","user_id"]
isOneToOne: false
      referencedRelation: "wallet_balances"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "transactions_to_wallet_id_user_id_fkey"
      columns: ["to_wallet_id","user_id"]
isOneToOne: false
      referencedRelation: "wallets"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "transactions_wallet_id_user_id_fkey"
      columns: ["wallet_id","user_id"]
isOneToOne: false
      referencedRelation: "wallet_balances"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "transactions_wallet_id_user_id_fkey"
      columns: ["wallet_id","user_id"]
isOneToOne: false
      referencedRelation: "wallets"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"wallets": {
                  Row: {
                    "archived": boolean,"id": string,"initial_balance": number,"institution": string | null,"name": string,"purpose": string | null,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived"?: boolean,"id"?: string,"initial_balance"?: number,"institution"?: string | null,"name": string,"purpose"?: string | null,"type": string,"user_id"?: string
                  }
                  Update: {
                    "archived"?: boolean,"id"?: string,"initial_balance"?: number,"institution"?: string | null,"name"?: string,"purpose"?: string | null,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "wallet_balances": {
                  Row: {
                    "balance": number | null,"id": string,"name": string,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "create_transaction":
{ Args: { "p": Json }; Returns: string
                           },
"update_transaction":
{ Args: { "p": Json }; Returns: string
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
