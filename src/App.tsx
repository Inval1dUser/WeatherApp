import './App.css';
import Navbar from './components/Navbar';
import WeatherTables from './components/WeatherTables';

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
          {/* Put map here when it's fixed.*/}
          <p>map</p>
        </div>
        <div className='spacer'></div>
      </section>

      <section id='data-display'>
        <div className='spacer'></div>
        <WeatherTables />
        <div className='spacer'></div>
      </section>

      <section></section>
    </div>
  )
}

export default App;
