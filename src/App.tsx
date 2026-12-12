import './App.css';
import Navbar from './components/Navbar';
import WeatherTables from './components/WeatherTables';
import Map from './map/Map';

function App() {
  return (
    <div className='app-container'>
      <Navbar />
      <section id='center'>
        <div className='options'>
          {/* Put options component here when after impl*/}
          <p>options</p>
        </div>
        <div className='map'>
          <Map/>
        </div>
        <div className='spacer'></div>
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
