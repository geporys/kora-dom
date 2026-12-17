import React from 'react';
import Header from './vue/Header';
import FirstPage from './vue/FirstPage';
import Homes from './vue/Homes';
import About from './vue/About';
import Advantage from './vue/Advantage';
import Order from './vue/Order';
import Reason from './vue/Reason';
import Questions from './vue/Questions';
import Map from './vue/Map';
import scrollToElement from 'scroll-to-element';
import SnackbarConst from "./components/SnackbarConst";

const App = () => {
  const [form, setFrom] = React.useState({ comment: '' });
  const orderRef = React.useRef(null);
  const homeRef = React.useRef(null);
  const [stateSnackbar, setStateSnackbar] = React.useState(null);
  // Only the order description is pre-filled; phone and e-mail stay as the visitor typed them.
  const makeOrder = (newForm = {}) => {
    setFrom({ comment: newForm.comment || '' });
    setStateSnackbar({
      text: newForm.comment
        ? 'Описание заказа заполнено автоматически. Оставьте телефон или e-mail, и мы свяжемся с вами.'
        : 'Оставьте телефон или e-mail и опишите заказ, мы свяжемся с вами.',
      severity: 'info',
    });
    if (orderRef.current) {
      scrollToElement(orderRef.current);
    }
  };

    const handleClose = (props) =>{
        setStateSnackbar(null);
    };

  return (
    <>
      <Header />
      <FirstPage homeRef={homeRef} makeOrder={makeOrder} />
      <Homes ref={homeRef} makeOrder={makeOrder} />
      <About />
      <Advantage />
      <Reason />
      <Questions />
      <Order ref={orderRef} form={form} />
      <Map />
        {stateSnackbar && <SnackbarConst
          onClose={handleClose}
          open={Boolean(stateSnackbar)}
          text={stateSnackbar.text}
          severity={stateSnackbar.severity}
      />}
    </>
  );
};

export default App;
