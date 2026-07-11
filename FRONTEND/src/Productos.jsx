import './App.css';
import {useState, useEffect,useRef} from 'react'
import "./terms.css"
import { useLocation, useNavigate } from 'react-router-dom';
import Footer from './components/Footer';
import Navbar from './components/Navbar'

function Products() {
  const [menuVisible, setMenuVisible] = useState(false);
  const [isOpen, setIsOpen] = useState(false)
  let navigate = useNavigate()
  const [securePlans, setSecurePlans] = useState([])
  return (
    <div className='home'>
      <Navbar menuVisible={menuVisible} setMenuVisible={setMenuVisible}></Navbar>
    <div className='title-productos'>
      <div className='texto'>
        <h2 className='title'>Lo que ofrecemos</h2>
      </div>
    </div>

    <div className='productos-contain'>
      <div className='sec1-productos'>
        {["Asistencia médica", "Vuelos", "Vehículos", "Alojamiento"].map((item) => <a href='#' className='product-placeholder' key={item}>{item}</a>)}
      </div>
      <div className='sec2-productos'>
        {["Beneficios", "Tours", "Cruceros", "Tienda virtual"].map((item) => <a href='#' className='product-placeholder' key={item}>{item}</a>)}
      </div>
    </div>

    <Footer />
    </div>
      



  );
}

export default Products;
