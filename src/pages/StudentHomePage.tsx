import { HeroSection } from '../components/home/HeroSection';
import { NearbyVansSection } from '../components/home/NearbyVansSection';
import { StudentRecommendationsSection } from '../components/home/StudentRecommendationsSection';
import { StudentFavouritesSection } from '../components/home/StudentFavouritesSection';
import { HowItWorksSection } from '../components/home/HowItWorksSection';
import { CallVanPromoSection } from '../components/home/CallVanPromoSection';

export function StudentHomePage() {
  return (
    <div>
      <HeroSection />
      <NearbyVansSection />
      <StudentRecommendationsSection />
      <StudentFavouritesSection />
      <HowItWorksSection />
      <CallVanPromoSection />
    </div>
  );
}
