import { CadrePublic } from "@/composants/cadre-public";

export default function LayoutPublic({ children }: LayoutProps<"/">) {
  return <CadrePublic>{children}</CadrePublic>;
}
