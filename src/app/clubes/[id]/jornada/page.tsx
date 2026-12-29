import { JornadaDoClube } from "@/components/clube/JornadaDoClube";
import { RankingDoClube } from "@/components/clube/RankingDoClube";

export default function JornadaPage() {
  return <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-10">
    <JornadaDoClube />
    <RankingDoClube />
  </div>;
}
