import Banner from "../components/Banner";
import BestSeller from "../components/BestSeller";
import Category from "../components/Category";
import DirectOrder from "../components/DirectOrder";
import NewsLetter from "../components/NewsLetter";

const Home = () => {
  return (
    <div id="main-content" role="main" className="mt-6 md:mt-10 space-y-0">
      <Banner />
      {/* <Category /> */}

      <BestSeller />
      <DirectOrder />
    </div>
  );
};
export default Home;
