import { routeEquipe } from "@/lib/auth/route";
import { preparerEnvoi } from "@/lib/metier/medias";
import { clientAdmin } from "@/lib/supabase/admin";

export const POST = routeEquipe((membre) => preparerEnvoi(membre, clientAdmin()));
