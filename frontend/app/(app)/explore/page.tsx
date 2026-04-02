import { ExploreGridSimple } from "../../../components/explore-grid-simple";

export default function ExplorePage() {
  return (
    <div className="flex flex-col gap-8">
      {/* Page Title */}
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
          <span className="text-5xl">💖</span>
          Explore
        </h1>
        <p className="text-white/70 text-lg">
          Discover amazing people, send likes, and start your decentralized dating journey
        </p>
      </div>

      {/* Explore Grid */}
      <ExploreGridSimple />
    </div>
  );
}
