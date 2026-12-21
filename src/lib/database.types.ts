
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "app_release": {
                  Row: {
                    "download_url": string | null,"latest_version": string,"platform": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "download_url"?: string | null,"latest_version": string,"platform": string,"updated_at"?: string
                  }
                  Update: {
                    "download_url"?: string | null,"latest_version"?: string,"platform"?: string,"updated_at"?: string
                  }
                  Relationships: [

                  ]
                },"cart_items": {
                  Row: {
                    "cart_recipe_id": string,"checked": boolean,"id": string,"name": string,"note": string | null,"position": number,"quantity": number | null,"unit_code": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cart_recipe_id": string,"checked"?: boolean,"id"?: string,"name": string,"note"?: string | null,"position": number,"quantity"?: number | null,"unit_code"?: string | null
                  }
                  Update: {
                    "cart_recipe_id"?: string,"checked"?: boolean,"id"?: string,"name"?: string,"note"?: string | null,"position"?: number,"quantity"?: number | null,"unit_code"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "cart_items_cart_recipe_id_fkey"
      columns: ["cart_recipe_id"]
isOneToOne: false
      referencedRelation: "cart_recipes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "cart_items_unit_code_fkey"
      columns: ["unit_code"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["code"]
    }
                  ]
                },"cart_recipes": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"recipe_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"recipe_id"?: string | null,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"recipe_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cart_recipes_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: false
      referencedRelation: "recipes"
      referencedColumns: ["id"]
    }
                  ]
                },"cookbook_invites": {
                  Row: {
                    "accepted_at": string | null,"cookbook_id": string,"created_at": string,"email": string,"id": string,"invited_by": string | null,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"cookbook_id": string,"created_at"?: string,"email": string,"id"?: string,"invited_by"?: string | null,"role": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"cookbook_id"?: string,"created_at"?: string,"email"?: string,"id"?: string,"invited_by"?: string | null,"role"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cookbook_invites_cookbook_id_fkey"
      columns: ["cookbook_id"]
isOneToOne: false
      referencedRelation: "cookbooks"
      referencedColumns: ["id"]
    }
                  ]
                },"cookbook_members": {
                  Row: {
                    "cookbook_id": string,"created_at": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cookbook_id": string,"created_at"?: string,"role": string,"user_id": string
                  }
                  Update: {
                    "cookbook_id"?: string,"created_at"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "cookbook_members_cookbook_id_fkey"
      columns: ["cookbook_id"]
isOneToOne: false
      referencedRelation: "cookbooks"
      referencedColumns: ["id"]
    }
                  ]
                },"cookbooks": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"is_personal": boolean,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"is_personal"?: boolean,"name": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"is_personal"?: boolean,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"course_types": {
                  Row: {
                    "code": string,"id": number,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"id": number,"sort_order": number
                  }
                  Update: {
                    "code"?: string,"id"?: number,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "can_invite": boolean,"color_mode": string,"created_at": string,"default_cookbook_id": string | null,"display_name": string | null,"email": string | null,"is_admin": boolean,"is_read_only": boolean,"language": string,"nickname_chosen": boolean,"theme": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "can_invite"?: boolean,"color_mode"?: string,"created_at"?: string,"default_cookbook_id"?: string | null,"display_name"?: string | null,"email"?: string | null,"is_admin"?: boolean,"is_read_only"?: boolean,"language"?: string,"nickname_chosen"?: boolean,"theme"?: string,"user_id": string
                  }
                  Update: {
                    "can_invite"?: boolean,"color_mode"?: string,"created_at"?: string,"default_cookbook_id"?: string | null,"display_name"?: string | null,"email"?: string | null,"is_admin"?: boolean,"is_read_only"?: boolean,"language"?: string,"nickname_chosen"?: boolean,"theme"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_default_cookbook_id_fkey"
      columns: ["default_cookbook_id"]
isOneToOne: false
      referencedRelation: "cookbooks"
      referencedColumns: ["id"]
    }
                  ]
                },"recipe_comment_votes": {
                  Row: {
                    "comment_id": string,"created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "comment_id": string,"created_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "comment_id"?: string,"created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipe_comment_votes_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "recipe_comments"
      referencedColumns: ["id"]
    }
                  ]
                },"recipe_comments": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"parent_id": string | null,"recipe_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"parent_id"?: string | null,"recipe_id": string,"user_id"?: string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"parent_id"?: string | null,"recipe_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipe_comments_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "recipe_comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recipe_comments_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: false
      referencedRelation: "recipes"
      referencedColumns: ["id"]
    }
                  ]
                },"recipe_ingredients": {
                  Row: {
                    "id": string,"name": string,"note": string | null,"position": number,"quantity": number | null,"recipe_id": string,"unit_code": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"name": string,"note"?: string | null,"position": number,"quantity"?: number | null,"recipe_id": string,"unit_code"?: string | null
                  }
                  Update: {
                    "id"?: string,"name"?: string,"note"?: string | null,"position"?: number,"quantity"?: number | null,"recipe_id"?: string,"unit_code"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipe_ingredients_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: false
      referencedRelation: "recipes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recipe_ingredients_unit_code_fkey"
      columns: ["unit_code"]
isOneToOne: false
      referencedRelation: "units"
      referencedColumns: ["code"]
    }
                  ]
                },"recipes": {
                  Row: {
                    "cookbook_id": string,"course_type_id": number | null,"created_at": string,"created_by": string | null,"description": string | null,"id": string,"image_path": string | null,"instructions": string | null,"is_fast": boolean,"is_imported": boolean,"name": string,"servings": number | null,"side_dishes": (string)[],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cookbook_id": string,"course_type_id"?: number | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"image_path"?: string | null,"instructions"?: string | null,"is_fast"?: boolean,"is_imported"?: boolean,"name": string,"servings"?: number | null,"side_dishes"?: (string)[],"updated_at"?: string
                  }
                  Update: {
                    "cookbook_id"?: string,"course_type_id"?: number | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"image_path"?: string | null,"instructions"?: string | null,"is_fast"?: boolean,"is_imported"?: boolean,"name"?: string,"servings"?: number | null,"side_dishes"?: (string)[],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "recipes_cookbook_id_fkey"
      columns: ["cookbook_id"]
isOneToOne: false
      referencedRelation: "cookbooks"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recipes_course_type_id_fkey"
      columns: ["course_type_id"]
isOneToOne: false
      referencedRelation: "course_types"
      referencedColumns: ["id"]
    }
                  ]
                },"app_limits": {
                  Row: {
                    "key": string,"updated_at": string,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"updated_at"?: string,"value": number
                  }
                  Update: {
                    "key"?: string,"updated_at"?: string,"value"?: number
                  }
                  Relationships: [
                    
                  ]
                },"side_dish_presets": {
                  Row: {
                    "name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "name": string,"sort_order": number
                  }
                  Update: {
                    "name"?: string,"sort_order"?: number
                  }
                  Relationships: [

                  ]
                },"units": {
                  Row: {
                    "code": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"sort_order": number
                  }
                  Update: {
                    "code"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"univ": {
                  Row: {
                    "key": string,"lang": string,"text": string
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"lang": string,"text": string
                  }
                  Update: {
                    "key"?: string,"lang"?: string,"text"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_invite":
{ Args: { "p_invite_id": string }; Returns: string
                           },
"add_to_cart":
{ Args: { "p_recipe_id": string }; Returns: undefined
                           },
"create_cookbook":
{ Args: { "p_name": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"id": string,
"name": string
            }
                          SetofOptions: {
        from: "*"
        to: "cookbooks"
        isOneToOne: true
        isSetofReturn: false
      } },
"generate_menu":
{ Args: { "p_cookbook_id": string,"p_count": number,"p_course_type_ids"?: (number)[],"p_speed"?: string }; Returns: {
              "cookbook_id": string,
"course_type_id": number | null,
"created_at": string,
"created_by": string | null,
"description": string | null,
"id": string,
"image_path": string | null,
"instructions": string | null,
"is_fast": boolean,
"is_imported": boolean,
"name": string,
"servings": number | null,
"side_dishes": (string)[],
"updated_at": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "recipes"
        isOneToOne: false
        isSetofReturn: true
      } },
"has_cookbook_role":
{ Args: { "p_cookbook_id": string,"p_roles"?: (string)[] }; Returns: boolean
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"admin_list_users":
{ Args: Record<PropertyKey, never>; Returns: {
              "can_invite": boolean,"created_at": string,"display_name": string | null,"email": string | null,"is_admin": boolean,"is_read_only": boolean,"user_id": string
            }[]
                           },
"admin_set_permissions":
{ Args: { "p_can_invite": boolean,"p_is_admin": boolean,"p_is_read_only": boolean,"p_user_id": string }; Returns: undefined
                           },
"admin_add_side_dish":
{ Args: { "p_name": string }; Returns: undefined
                           },
"admin_delete_side_dish":
{ Args: { "p_name": string }; Returns: undefined
                           },
"admin_add_unit":
{ Args: { "p_label": string }; Returns: undefined
                           },
"admin_delete_unit":
{ Args: { "p_code": string }; Returns: undefined
                           },
"admin_set_limit":
{ Args: { "p_key": string,"p_value": number }; Returns: undefined
                           },
"admin_set_univ":
{ Args: { "p_key": string,"p_lang": string,"p_text": string }; Returns: undefined
                           },
"can_invite":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_read_only":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"list_recipe_comments":
{ Args: { "p_recipe_id": string }; Returns: {
              "author": string,"body": string,"created_at": string,"id": string,"parent_id": string,"user_id": string,"voted": boolean,"votes": number
            }[]
                           },
"invitable_users":
{ Args: { "p_cookbook_id": string }; Returns: {
              "display_name": string,"email": string,"user_id": string
            }[]
                           },
"my_pending_invites":
{ Args: Record<PropertyKey, never>; Returns: {
              "cookbook_id": string,"cookbook_name": string,"created_at": string,"id": string,"invited_by_email": string,"role": string
            }[]
                           },
"random_recipe":
{ Args: { "p_cookbook_id": string,"p_course_type_id"?: number,"p_exclude"?: (string)[],"p_imported"?: boolean,"p_is_fast"?: boolean,"p_side_dish"?: string }; Returns: Json
                           },
"recipe_image_cookbook":
{ Args: { "p_name": string }; Returns: string
                           },
"recipe_image_in_use":
{ Args: { "p_name": string }; Returns: boolean
                           },
"save_recipe":
{ Args: { "p_ingredients"?: Json,"p_recipe": Json }; Returns: string
                           },
"shares_cookbook_with":
{ Args: { "p_user_id": string }; Returns: boolean
                           },
"side_dish_options":
{ Args: { "p_cookbook_id": string }; Returns: string[]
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
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
