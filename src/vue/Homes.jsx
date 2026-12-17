import React, { useState, forwardRef, useEffect } from 'react';
import { makeStyles } from '@material-ui/core/styles';
import Section from '../components/Section';
import Home from '../components/Home';
import HomeDrawer from '../components/HomeDrawer';
import axios from 'axios';
import Typography from '@material-ui/core/Typography';
import { CONTACT_PHONE, CONTACT_PHONE_LINK } from '../contacts';

const useStyle = makeStyles({
  content: {
    display: 'flex',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  emptyHome: {
    width: 500,
  },
});

const Homes = forwardRef(({ makeOrder }, ref) => {
  const classes = useStyle();
  // Keep the selected house while the drawer slides out, so it does not go blank.
  const [selectedHome, setSelectedHome] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const handleClick = (home) => () => {
    setSelectedHome(home);
    setDrawerOpen(true);
  };
  const handleClose = () => {
    setDrawerOpen(false);
  };

  const [homes, setHomes] = useState([]);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    axios
      .get('https://storage.yandexcloud.net/for-projects/kora-dom/home.json')
      .then((response) => setHomes(Array.isArray(response.data) ? response.data : []))
      .catch(() => setLoadError(true));
  }, []);

  return (
    <>
      <Section ref={ref} id="homes" title="Наши дома" color="gray">
        <div className={classes.content}>
          {loadError && (
            <Typography>
              Не удалось загрузить каталог домов. Обновите страницу или позвоните нам:{' '}
              <a href={CONTACT_PHONE_LINK}>{CONTACT_PHONE}</a>.
            </Typography>
          )}
          {homes.map(({ id, imgs, title, description, ...props }) => (
            <Home
              onClick={handleClick({ imgs, title, description, ...props })}
              key={id}
              image={imgs[0]}
              title={title}
              description={description}
            />
          ))}
          <div className={classes.emptyHome} />
        </div>
      </Section>
      <HomeDrawer
        open={drawerOpen}
        makeOrder={makeOrder}
        onClose={handleClose}
        home={selectedHome}
      />
    </>
  );
});

export default Homes;
