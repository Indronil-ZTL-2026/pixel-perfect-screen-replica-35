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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      ai_agents: {
        Row: {
          demo_id: string
          enabled: boolean
          human_point: string
          id: string
          inputs: string
          kind: string
          last_activity_min: number
          limits: string
          name: string
          outputs: string
          prompt: string
          purpose: string
          role_text: string
          sort: number
          uses_live_ai: boolean
        }
        ComputedFields: never
        Insert: {
          demo_id: string
          enabled?: boolean
          human_point: string
          id: string
          inputs: string
          kind: string
          last_activity_min?: number
          limits: string
          name: string
          outputs: string
          prompt: string
          purpose: string
          role_text: string
          sort?: number
          uses_live_ai?: boolean
        }
        Update: {
          demo_id?: string
          enabled?: boolean
          human_point?: string
          id?: string
          inputs?: string
          kind?: string
          last_activity_min?: number
          limits?: string
          name?: string
          outputs?: string
          prompt?: string
          purpose?: string
          role_text?: string
          sort?: number
          uses_live_ai?: boolean
        }
        Relationships: []
      }
      ai_decisions: {
        Row: {
          agent_id: string
          at_min: number
          confidence: number
          decided_by: string | null
          demo_id: string
          id: string
          input: string
          output: string
          reason: string
          ref_id: string | null
          ref_type: string | null
          source: string
          status: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          agent_id: string
          at_min?: number
          confidence?: number
          decided_by?: string | null
          demo_id: string
          id: string
          input: string
          output: string
          reason: string
          ref_id?: string | null
          ref_type?: string | null
          source?: string
          status?: string
          subject: string
        }
        Update: {
          agent_id?: string
          at_min?: number
          confidence?: number
          decided_by?: string | null
          demo_id?: string
          id?: string
          input?: string
          output?: string
          reason?: string
          ref_id?: string | null
          ref_type?: string | null
          source?: string
          status?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_decisions_demo_id_agent_id_fkey"
            columns: ["demo_id", "agent_id"]
            isOneToOne: false
            referencedRelation: "ai_agents"
            referencedColumns: ["demo_id", "id"]
          },
        ]
      }
      app_users: {
        Row: {
          demo_id: string
          id: string
          last_active_min: number
          name: string
          phone_masked: string
          role: string
          status: string
          works_at: string
        }
        ComputedFields: never
        Insert: {
          demo_id: string
          id: string
          last_active_min?: number
          name: string
          phone_masked: string
          role: string
          status?: string
          works_at?: string
        }
        Update: {
          demo_id?: string
          id?: string
          last_active_min?: number
          name?: string
          phone_masked?: string
          role?: string
          status?: string
          works_at?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor: string
          area: string
          at_min: number
          demo_id: string
          detail: string
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor: string
          area?: string
          at_min?: number
          demo_id: string
          detail?: string
          id: string
          role: string
        }
        Update: {
          action?: string
          actor?: string
          area?: string
          at_min?: number
          demo_id?: string
          detail?: string
          id?: string
          role?: string
        }
        Relationships: []
      }
      automation_runs: {
        Row: {
          at_min: number
          automation_id: string
          demo_id: string
          detail: string
          id: string
          mode: string
          result: string
        }
        ComputedFields: never
        Insert: {
          at_min?: number
          automation_id: string
          demo_id: string
          detail?: string
          id: string
          mode?: string
          result?: string
        }
        Update: {
          at_min?: number
          automation_id?: string
          demo_id?: string
          detail?: string
          id?: string
          mode?: string
          result?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_runs_demo_id_automation_id_fkey"
            columns: ["demo_id", "automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["demo_id", "id"]
          },
        ]
      }
      automations: {
        Row: {
          action_text: string
          demo_id: string
          enabled: boolean
          id: string
          name: string
          sample_message: string
          sort: number
          trigger_text: string
        }
        ComputedFields: never
        Insert: {
          action_text: string
          demo_id: string
          enabled?: boolean
          id: string
          name: string
          sample_message: string
          sort?: number
          trigger_text: string
        }
        Update: {
          action_text?: string
          demo_id?: string
          enabled?: boolean
          id?: string
          name?: string
          sample_message?: string
          sort?: number
          trigger_text?: string
        }
        Relationships: []
      }
      chamber_sessions: {
        Row: {
          booked_base: number
          capacity: number
          chamber_id: string
          day_offset: number
          demo_id: string
          doctor_id: string
          doctor_status: string
          ends_min: number
          id: string
          late_total_min: number
          report_priority: boolean
          report_warning_closed: boolean
          resume_at_min: number | null
          starts_min: number
        }
        ComputedFields: never
        Insert: {
          booked_base?: number
          capacity?: number
          chamber_id: string
          day_offset?: number
          demo_id: string
          doctor_id: string
          doctor_status?: string
          ends_min: number
          id: string
          late_total_min?: number
          report_priority?: boolean
          report_warning_closed?: boolean
          resume_at_min?: number | null
          starts_min: number
        }
        Update: {
          booked_base?: number
          capacity?: number
          chamber_id?: string
          day_offset?: number
          demo_id?: string
          doctor_id?: string
          doctor_status?: string
          ends_min?: number
          id?: string
          late_total_min?: number
          report_priority?: boolean
          report_warning_closed?: boolean
          resume_at_min?: number | null
          starts_min?: number
        }
        Relationships: [
          {
            foreignKeyName: "chamber_sessions_demo_id_chamber_id_fkey"
            columns: ["demo_id", "chamber_id"]
            isOneToOne: false
            referencedRelation: "chambers"
            referencedColumns: ["demo_id", "id"]
          },
          {
            foreignKeyName: "chamber_sessions_demo_id_doctor_id_fkey"
            columns: ["demo_id", "doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["demo_id", "id"]
          },
        ]
      }
      chambers: {
        Row: {
          address: string
          address_bn: string
          applied_min: number
          demo_id: string
          id: string
          name: string
          name_bn: string
          phone_masked: string
          status: string
        }
        ComputedFields: never
        Insert: {
          address: string
          address_bn: string
          applied_min?: number
          demo_id: string
          id: string
          name: string
          name_bn: string
          phone_masked: string
          status?: string
        }
        Update: {
          address?: string
          address_bn?: string
          applied_min?: number
          demo_id?: string
          id?: string
          name?: string
          name_bn?: string
          phone_masked?: string
          status?: string
        }
        Relationships: []
      }
      demo_state: {
        Row: {
          clock_started_at: string
          country: string
          currency: string
          default_language: string
          demo_id: string
          followup_days: number
          me_patient_id: string
          memory_consent: boolean
          report_visit_min: number
          sms_sandbox: boolean
          timezone: string
          travel_min: number
          warn_slack_min: number
        }
        ComputedFields: never
        Insert: {
          clock_started_at?: string
          country?: string
          currency?: string
          default_language?: string
          demo_id: string
          followup_days?: number
          me_patient_id?: string
          memory_consent?: boolean
          report_visit_min?: number
          sms_sandbox?: boolean
          timezone?: string
          travel_min?: number
          warn_slack_min?: number
        }
        Update: {
          clock_started_at?: string
          country?: string
          currency?: string
          default_language?: string
          demo_id?: string
          followup_days?: number
          me_patient_id?: string
          memory_consent?: boolean
          report_visit_min?: number
          sms_sandbox?: boolean
          timezone?: string
          travel_min?: number
          warn_slack_min?: number
        }
        Relationships: []
      }
      doctors: {
        Row: {
          chamber_id: string
          degree: string
          demo_id: string
          fee_bdt: number
          id: string
          name: string
          name_bn: string
          next_free_in_days: number
          specialty: string
          specialty_bn: string
        }
        ComputedFields: never
        Insert: {
          chamber_id: string
          degree: string
          demo_id: string
          fee_bdt: number
          id: string
          name: string
          name_bn: string
          next_free_in_days?: number
          specialty: string
          specialty_bn: string
        }
        Update: {
          chamber_id?: string
          degree?: string
          demo_id?: string
          fee_bdt?: number
          id?: string
          name?: string
          name_bn?: string
          next_free_in_days?: number
          specialty?: string
          specialty_bn?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctors_demo_id_chamber_id_fkey"
            columns: ["demo_id", "chamber_id"]
            isOneToOne: false
            referencedRelation: "chambers"
            referencedColumns: ["demo_id", "id"]
          },
        ]
      }
      followups: {
        Row: {
          ai_reason: string | null
          ai_source: string | null
          ai_summary: string | null
          answered_min: number | null
          demo_id: string
          doctor_id: string
          doctor_reply: string | null
          feeling: string | null
          id: string
          new_problem: string | null
          patient_id: string
          replied_min: number | null
          status: string
          summary_status: string
          taking_medicine: boolean | null
          visit_min: number
          visit_reason: string
        }
        ComputedFields: never
        Insert: {
          ai_reason?: string | null
          ai_source?: string | null
          ai_summary?: string | null
          answered_min?: number | null
          demo_id: string
          doctor_id: string
          doctor_reply?: string | null
          feeling?: string | null
          id: string
          new_problem?: string | null
          patient_id: string
          replied_min?: number | null
          status?: string
          summary_status?: string
          taking_medicine?: boolean | null
          visit_min: number
          visit_reason: string
        }
        Update: {
          ai_reason?: string | null
          ai_source?: string | null
          ai_summary?: string | null
          answered_min?: number | null
          demo_id?: string
          doctor_id?: string
          doctor_reply?: string | null
          feeling?: string | null
          id?: string
          new_problem?: string | null
          patient_id?: string
          replied_min?: number | null
          status?: string
          summary_status?: string
          taking_medicine?: boolean | null
          visit_min?: number
          visit_reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "followups_demo_id_doctor_id_fkey"
            columns: ["demo_id", "doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["demo_id", "id"]
          },
          {
            foreignKeyName: "followups_demo_id_patient_id_fkey"
            columns: ["demo_id", "patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["demo_id", "id"]
          },
        ]
      }
      kb_docs: {
        Row: {
          body: string
          demo_id: string
          enabled: boolean
          id: string
          tags: string
          title: string
          title_bn: string
          updated_min: number
        }
        ComputedFields: never
        Insert: {
          body: string
          demo_id: string
          enabled?: boolean
          id: string
          tags?: string
          title: string
          title_bn: string
          updated_min?: number
        }
        Update: {
          body?: string
          demo_id?: string
          enabled?: boolean
          id?: string
          tags?: string
          title?: string
          title_bn?: string
          updated_min?: number
        }
        Relationships: []
      }
      memory_items: {
        Row: {
          at_min: number
          content: string
          demo_id: string
          id: string
          kind: string
          patient_id: string
        }
        ComputedFields: never
        Insert: {
          at_min?: number
          content: string
          demo_id: string
          id: string
          kind: string
          patient_id: string
        }
        Update: {
          at_min?: number
          content?: string
          demo_id?: string
          id?: string
          kind?: string
          patient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memory_items_demo_id_patient_id_fkey"
            columns: ["demo_id", "patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["demo_id", "id"]
          },
        ]
      }
      patients: {
        Row: {
          age: number
          demo_id: string
          guardian_id: string | null
          id: string
          name: string
          name_bn: string
          phone_masked: string
          sex: string
          village: string
          village_bn: string
        }
        ComputedFields: never
        Insert: {
          age: number
          demo_id: string
          guardian_id?: string | null
          id: string
          name: string
          name_bn: string
          phone_masked: string
          sex: string
          village: string
          village_bn: string
        }
        Update: {
          age?: number
          demo_id?: string
          guardian_id?: string | null
          id?: string
          name?: string
          name_bn?: string
          phone_masked?: string
          sex?: string
          village?: string
          village_bn?: string
        }
        Relationships: []
      }
      queue_entries: {
        Row: {
          ai_reason: string | null
          ai_source: string | null
          ai_summary: string | null
          booked_by: string | null
          called_at_min: number | null
          complaint: string
          created_min: number
          demo_id: string
          done_at_min: number | null
          id: string
          lane: string
          patient_id: string
          report_note: string | null
          serial: number
          session_id: string
          source: string
          status: string
          summary_status: string
        }
        ComputedFields: never
        Insert: {
          ai_reason?: string | null
          ai_source?: string | null
          ai_summary?: string | null
          booked_by?: string | null
          called_at_min?: number | null
          complaint?: string
          created_min?: number
          demo_id: string
          done_at_min?: number | null
          id: string
          lane?: string
          patient_id: string
          report_note?: string | null
          serial: number
          session_id: string
          source?: string
          status?: string
          summary_status?: string
        }
        Update: {
          ai_reason?: string | null
          ai_source?: string | null
          ai_summary?: string | null
          booked_by?: string | null
          called_at_min?: number | null
          complaint?: string
          created_min?: number
          demo_id?: string
          done_at_min?: number | null
          id?: string
          lane?: string
          patient_id?: string
          report_note?: string | null
          serial?: number
          session_id?: string
          source?: string
          status?: string
          summary_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "queue_entries_demo_id_patient_id_fkey"
            columns: ["demo_id", "patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["demo_id", "id"]
          },
          {
            foreignKeyName: "queue_entries_demo_id_session_id_fkey"
            columns: ["demo_id", "session_id"]
            isOneToOne: false
            referencedRelation: "chamber_sessions"
            referencedColumns: ["demo_id", "id"]
          },
        ]
      }
      sms_outbox: {
        Row: {
          at_min: number
          body: string
          demo_id: string
          id: string
          reason: string
          to_masked: string
          to_name: string
        }
        ComputedFields: never
        Insert: {
          at_min?: number
          body: string
          demo_id: string
          id: string
          reason?: string
          to_masked: string
          to_name: string
        }
        Update: {
          at_min?: number
          body?: string
          demo_id?: string
          id?: string
          reason?: string
          to_masked?: string
          to_name?: string
        }
        Relationships: []
      }
      waitlist_entries: {
        Row: {
          booked_by: string | null
          complaint: string
          created_min: number
          demo_id: string
          doctor_id: string
          id: string
          offered_min: number | null
          offered_serial: number | null
          patient_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          booked_by?: string | null
          complaint?: string
          created_min?: number
          demo_id: string
          doctor_id: string
          id: string
          offered_min?: number | null
          offered_serial?: number | null
          patient_id: string
          status?: string
        }
        Update: {
          booked_by?: string | null
          complaint?: string
          created_min?: number
          demo_id?: string
          doctor_id?: string
          id?: string
          offered_min?: number | null
          offered_serial?: number | null
          patient_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "waitlist_entries_demo_id_doctor_id_fkey"
            columns: ["demo_id", "doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["demo_id", "id"]
          },
          {
            foreignKeyName: "waitlist_entries_demo_id_patient_id_fkey"
            columns: ["demo_id", "patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["demo_id", "id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      copy_demo_template: { Args: { target: string }; Returns: undefined }
      delete_my_demo: { Args: Record<PropertyKey, never>; Returns: undefined }
      demo_tables: { Args: Record<PropertyKey, never>; Returns: string[] }
      ensure_demo: { Args: Record<PropertyKey, never>; Returns: boolean }
      reset_demo: { Args: Record<PropertyKey, never>; Returns: undefined }
      wipe_demo: { Args: { target: string }; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
