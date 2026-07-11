import Button from 'react-bootstrap/Button';
import OverlayTrigger from 'react-bootstrap/OverlayTrigger';
import Tooltip from 'react-bootstrap/Tooltip';
import Image from 'react-bootstrap/Image';
import 'bootstrap/dist/css/bootstrap.min.css';

// 🔹 Import de la imagen (antes era require)
import infoIcon from '../static/INFO.png';

// h
function TriggerRendererProp(infox) {
  return (
    <OverlayTrigger
      placement="bottom"
      overlay={
        <Tooltip id="button-tooltip-2" className="info-btn-overlay">
          {infox ? <p>{infox}</p> : <p>No hay info disponible.</p>}
        </Tooltip>
      }
    >
      {({ ref, ...triggerHandler }) => (
        <Button
          variant="light"
          {...triggerHandler}
          className="d-inline-flex align-items-center"
        >
          <Image
            ref={ref}
            roundedCircle
            src={infoIcon}
            alt="info"
          />
        </Button>
      )}
    </OverlayTrigger>
  );
}

export default TriggerRendererProp;
