
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "categories": {
                  Row: {
                    "description_en": string | null,"description_fr": string | null,"id": string,"nom_en": string | null,"nom_fr": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description_en"?: string | null,"description_fr"?: string | null,"id"?: string,"nom_en"?: string | null,"nom_fr": string,"slug": string
                  }
                  Update: {
                    "description_en"?: string | null,"description_fr"?: string | null,"id"?: string,"nom_en"?: string | null,"nom_fr"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"contenus_educatifs": {
                  Row: {
                    "corps_en": string | null,"corps_fr": string | null,"created_at": string,"est_publiee": boolean,"id": string,"niveau": string,"oeuvre_id": string | null,"slug": string,"source": string | null,"titre_en": string | null,"titre_fr": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "corps_en"?: string | null,"corps_fr"?: string | null,"created_at"?: string,"est_publiee"?: boolean,"id"?: string,"niveau": string,"oeuvre_id"?: string | null,"slug": string,"source"?: string | null,"titre_en"?: string | null,"titre_fr": string,"updated_at"?: string
                  }
                  Update: {
                    "corps_en"?: string | null,"corps_fr"?: string | null,"created_at"?: string,"est_publiee"?: boolean,"id"?: string,"niveau"?: string,"oeuvre_id"?: string | null,"slug"?: string,"source"?: string | null,"titre_en"?: string | null,"titre_fr"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contenus_educatifs_oeuvre_id_fkey"
      columns: ["oeuvre_id"]
isOneToOne: false
      referencedRelation: "oeuvres"
      referencedColumns: ["id"]
    }
                  ]
                },"contributions": {
                  Row: {
                    "created_at": string,"id": string,"oeuvre_id": string,"profil_id": string,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"oeuvre_id": string,"profil_id"?: string,"role": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"oeuvre_id"?: string,"profil_id"?: string,"role"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contributions_oeuvre_id_fkey"
      columns: ["oeuvre_id"]
isOneToOne: false
      referencedRelation: "oeuvres"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contributions_profil_id_fkey"
      columns: ["profil_id"]
isOneToOne: false
      referencedRelation: "profils"
      referencedColumns: ["id"]
    }
                  ]
                },"journal_securite": {
                  Row: {
                    "acteur": string | null,"action": string,"cible_id": string | null,"cible_type": string,"details": NonNullable<Json>,"horodatage": string,"id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "acteur"?: string | null,"action": string,"cible_id"?: string | null,"cible_type": string,"details"?: NonNullable<Json>,"horodatage"?: string,"id"?: never
                  }
                  Update: {
                    "acteur"?: string | null,"action"?: string,"cible_id"?: string | null,"cible_type"?: string,"details"?: NonNullable<Json>,"horodatage"?: string,"id"?: never
                  }
                  Relationships: [
                    
                  ]
                },"medias": {
                  Row: {
                    "chemin_brouillon": string,"chemin_public": string | null,"id": string,"legende_en": string | null,"legende_fr": string | null,"oeuvre_id": string,"ordre": number,"texte_alt": string | null,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chemin_brouillon": string,"chemin_public"?: string | null,"id"?: string,"legende_en"?: string | null,"legende_fr"?: string | null,"oeuvre_id": string,"ordre"?: number,"texte_alt"?: string | null,"type": string
                  }
                  Update: {
                    "chemin_brouillon"?: string,"chemin_public"?: string | null,"id"?: string,"legende_en"?: string | null,"legende_fr"?: string | null,"oeuvre_id"?: string,"ordre"?: number,"texte_alt"?: string | null,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "medias_oeuvre_id_fkey"
      columns: ["oeuvre_id"]
isOneToOne: false
      referencedRelation: "oeuvres"
      referencedColumns: ["id"]
    }
                  ]
                },"medias_autorisations": {
                  Row: {
                    "ajoutee_par": string,"chemin_fichier": string | null,"created_at": string,"description": string,"id": string,"media_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ajoutee_par"?: string,"chemin_fichier"?: string | null,"created_at"?: string,"description": string,"id"?: string,"media_id": string
                  }
                  Update: {
                    "ajoutee_par"?: string,"chemin_fichier"?: string | null,"created_at"?: string,"description"?: string,"id"?: string,"media_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "medias_autorisations_ajoutee_par_fkey"
      columns: ["ajoutee_par"]
isOneToOne: false
      referencedRelation: "profils"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "medias_autorisations_media_id_fkey"
      columns: ["media_id"]
isOneToOne: true
      referencedRelation: "medias"
      referencedColumns: ["id"]
    }
                  ]
                },"musees": {
                  Row: {
                    "description_en": string | null,"description_fr": string | null,"id": string,"latitude": number | null,"longitude": number | null,"nom": string,"region": string,"slug": string,"source": string | null,"ville": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description_en"?: string | null,"description_fr"?: string | null,"id"?: string,"latitude"?: number | null,"longitude"?: number | null,"nom": string,"region": string,"slug": string,"source"?: string | null,"ville": string
                  }
                  Update: {
                    "description_en"?: string | null,"description_fr"?: string | null,"id"?: string,"latitude"?: number | null,"longitude"?: number | null,"nom"?: string,"region"?: string,"slug"?: string,"source"?: string | null,"ville"?: string
                  }
                  Relationships: [
                    
                  ]
                },"oeuvres": {
                  Row: {
                    "a_la_une": boolean,"categorie_id": string,"contexte_fr": string | null,"created_at": string,"description_en": string | null,"description_fr": string | null,"epoque": string | null,"est_publiee": boolean,"id": string,"musee_id": string | null,"origine": string | null,"publiee_le": string | null,"recherche": unknown,"region": string | null,"site_id": string | null,"slug": string,"source": string | null,"titre_en": string | null,"titre_fr": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "a_la_une"?: boolean,"categorie_id": string,"contexte_fr"?: string | null,"created_at"?: string,"description_en"?: string | null,"description_fr"?: string | null,"epoque"?: string | null,"est_publiee"?: boolean,"id"?: string,"musee_id"?: string | null,"origine"?: string | null,"publiee_le"?: string | null,"recherche"?: never,"region"?: string | null,"site_id"?: string | null,"slug": string,"source"?: string | null,"titre_en"?: string | null,"titre_fr": string,"updated_at"?: string
                  }
                  Update: {
                    "a_la_une"?: boolean,"categorie_id"?: string,"contexte_fr"?: string | null,"created_at"?: string,"description_en"?: string | null,"description_fr"?: string | null,"epoque"?: string | null,"est_publiee"?: boolean,"id"?: string,"musee_id"?: string | null,"origine"?: string | null,"publiee_le"?: string | null,"recherche"?: never,"region"?: string | null,"site_id"?: string | null,"slug"?: string,"source"?: string | null,"titre_en"?: string | null,"titre_fr"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "oeuvres_categorie_id_fkey"
      columns: ["categorie_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "oeuvres_musee_id_fkey"
      columns: ["musee_id"]
isOneToOne: false
      referencedRelation: "musees"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "oeuvres_site_id_fkey"
      columns: ["site_id"]
isOneToOne: false
      referencedRelation: "sites"
      referencedColumns: ["id"]
    }
                  ]
                },"profils": {
                  Row: {
                    "created_at": string,"id": string,"nom_complet": string,"role": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id": string,"nom_complet"?: string,"role"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"nom_complet"?: string,"role"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"sites": {
                  Row: {
                    "description_en": string | null,"description_fr": string | null,"id": string,"latitude": number | null,"longitude": number | null,"nom": string,"region": string,"slug": string,"source": string | null,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description_en"?: string | null,"description_fr"?: string | null,"id"?: string,"latitude"?: number | null,"longitude"?: number | null,"nom": string,"region": string,"slug": string,"source"?: string | null,"type": string
                  }
                  Update: {
                    "description_en"?: string | null,"description_fr"?: string | null,"id"?: string,"latitude"?: number | null,"longitude"?: number | null,"nom"?: string,"region"?: string,"slug"?: string,"source"?: string | null,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "credits": {
                  Row: {
                    "nom_complet": string,"oeuvre_id": string,"role": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "contributions_oeuvre_id_fkey"
      columns: ["oeuvre_id"]
isOneToOne: false
      referencedRelation: "oeuvres"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "depublier_fiche":
{ Args: { "p_oeuvre_id": string }; Returns: (string)[]
                           },
"journaliser_action_serveur":
{ Args: { "p_acteur": string,"p_action": string,"p_cible_id": string,"p_details"?: Json }; Returns: undefined
                           },
"publier_fiche":
{ Args: { "p_chemins": Json,"p_oeuvre_id": string }; Returns: undefined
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
