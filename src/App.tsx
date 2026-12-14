import './App.css';
import Navbar from './components/Navbar';
import OptionsDrawer from './components/OptionsPopup';
import WeatherTables from './components/WeatherTables';
import Map from './map/Map';

function App() {
  return (
    <div className='app-container'>
      <Navbar />
      <section id='center'>
        <div className='map'>
          <OptionsDrawer />
          <Map/>
        </div>
      </section>

      <section id='data-display'>
        <div className='spacer'></div>
        <WeatherTables />
        <div className='spacer'></div>
      </section>
      <div className="ticks"></div>
      <section id="spacer"></section>
      <div className="footer">
        <p>© 2026 WeatherApp. All rights reserved.</p>
      </div>
    </div>
  )
}

export default App;
