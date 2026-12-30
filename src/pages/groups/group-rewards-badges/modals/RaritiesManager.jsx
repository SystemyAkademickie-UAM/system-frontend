import {useState, useEffect} from 'react';
import {getApiBaseUrl} from '../../../../constants/api.constants.js';
import {getOrCreateBrowserId} from '../../../../auth/browserIdStorage.js';
import {READLANGUAGECOOKIE} from '../../../../utils/LANGUAGECOOKIE.js';
import {publicIconPath} from '../../../../utils/publicAssetUrl.js';
import {Button, useToast} from '../../../../components/ui/index.js';

const theme = document.documentElement.getAttribute('data-theme');

var editicon;
if (theme == 'dark') {
  editicon = publicIconPath('edit-02-svgrepo-com.svg');
} else if (theme == 'light') {
  editicon = publicIconPath('edit-02-svgrepo-com-light.svg');
}
var deleteicon;
if (theme == 'dark') {
  deleteicon = publicIconPath('trash-01-svgrepo-com.svg');
} else if (theme == 'light') {
  deleteicon = publicIconPath('trash-01-svgrepo-com-light.svg');
}





const RARITIESSECTION__TEXTLABEL = {
  polish: 'Rzadkości',
  english: 'Rarities'
};

const NEWRARITYBUTTON__TEXTLABEL = {
  polish: 'Dodaj rzadkość',
  english: 'Add a rarity'
};

const CREATERARITYTITLE__TEXTLABEL = {
  polish: 'Dodaj rzadkość',
  english: 'Add a rarity'
};

const EDITRARITYTITLE__TEXTLABEL = {
  polish: 'Edytuj rzadkość',
  english: 'Edit rarity'
};

const NAMELABEL__TEXTLABEL = {
  polish: 'Nazwa rzadkości',
  english: 'Rarity name'
};

const COLORLABEL__TEXTLABEL = {
  polish: 'Kolor rzadkości',
  english: 'Rarity color'
};

const SAVEBUTTON__TEXTLABEL = {
  polish: 'Zapisz',
  english: 'Save'
};

const CANCELBUTTON__TEXTLABEL = {
  polish: 'Anuluj',
  english: 'Cancel'
};

const RARITYDELETECONFIRMATIONTITLE__TEXTLABEL = {
  polish: 'Potwierdzenie usunięcia rzadkości',
  english: 'Rarity deletion confirmation'
};

const RARITYDELETECONFIRMATIONTEXT__TEXTLABEL = {
  polish: 'Czy na pewno usunąć rzadkość: ',
  english: 'Are you sure you want to delete the rarity: '
};

const RARITYDELETECONFIRMATIONTEXTTEXT__TEXTLABEL = {
  polish: '? Tej operacji nie można cofnąć.',
  english: '? This operation cannot be undone.'
};

const NOBUTTON__TEXTLABEL = {
  polish: 'Nie',
  english: 'No'
};

const YESBUTTON__TEXTLABEL = {
  polish: 'Tak',
  english: 'Yes'
};

const RARITYNAMEEMPTYMESSAGE__TEXTLABEL = {
  polish: 'Nazwa rzadkości nie może być pusta.',
  english: 'Rarity name cannot be empty.'
};

const RARITYDELETEMINIMUMMESSAGE__TEXTLABEL = {
  polish: 'Nie można usunąć ostatniej rzadkości.',
  english: 'Cannot delete the last rarity.'
};

const RARITYCREATELIMITMESSAGE__TEXTLABEL = {
  polish: 'Nie można dodać rzadkości, gdyż osiągnięto limit 50 rzadkości.',
  english: 'Cannot add a rarity, because the limit of 50 rarities has been reached.'
};

const CLOSEBUTTON__TEXTLABEL = {
  polish: 'Zamknij',
  english: 'Close'
};

function preparecolor(data) {
  if (data == null || data == '') {
    return '1ecc38';
  }
  var color = data;
  if (color.substring(0, 1) == '#') {
    color = color.substring(1);
  }
  return color;
}

export default function RaritiesManager({isOpen, groupId, onClose}) {
  const {showError} = useToast();

  const [LANGUAGE] = useState(READLANGUAGECOOKIE);

  const [rarities, setRarities] = useState([]);

  const [raritydeleteconfirmationopen, setRaritydeleteconfirmationopen] = useState(0);
  const [raritydeleteconfirmationid, setRaritydeleteconfirmationid] = useState(0);
  const [raritydeleteconfirmationname, setRaritydeleteconfirmationname] = useState('');

  const [editoropen, setEditoropen] = useState(0);
  const [editormode, setEditormode] = useState(0);
  const [editorid, setEditorid] = useState(0);
  const [editorname, setEditorname] = useState('');
  const [editorcolor, setEditorcolor] = useState('1ecc38');





  async function onFetchRarities() {


    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/groups/' + groupId + '/badge-tiers';

      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserid
        }
      });

      const responsetext = await response.text();


      let data;

      try {
        data = JSON.parse(responsetext);
      } catch {

      }



      let receiveddata = data;

      const receivedrarities = [];

      let i = 0;

      while (i < receiveddata.length) {

        receivedrarities.push({
          id: receiveddata[i].id,
          name: receiveddata[i].name,
          color: preparecolor(receiveddata[i].color),
          displayOrder: receiveddata[i].displayOrder,
          badgeCount: receiveddata[i].badgeCount
        });

        i = i + 1;
      }

      setRarities(receivedrarities);

    } catch (error) {



    }
  }





  async function onCreateRarity(name, color) {


    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/groups/' + groupId + '/badge-tiers';

      const bodydata = {
        name: name,
        color: '#' + color
      };

      const response = await fetch(url, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserid
        },
        body: JSON.stringify(bodydata)
      });

      const responsetext = await response.text();



      let data;

      try {
        data = JSON.parse(responsetext);
      } catch {

      }



    } catch (error) {



    }
  }





  async function onUpdateRarity(rarityId, name, color) {


    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/groups/' + groupId + '/badge-tiers/' + rarityId;

      const bodydata = {
        name: name,
        color: '#' + color
      };

      const response = await fetch(url, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserid
        },
        body: JSON.stringify(bodydata)
      });

      const responsetext = await response.text();



      let data;

      try {
        data = JSON.parse(responsetext);
      } catch {

      }



    } catch (error) {



    }
  }





  async function onDeleteRarity(rarityId) {


    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/groups/' + groupId + '/badge-tiers/' + rarityId;

      const response = await fetch(url, {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Browser-ID': browserid
        }
      });

      const responsetext = await response.text();



      let data;

      try {
        data = JSON.parse(responsetext);
      } catch {

      }



      onFetchRarities();

    } catch (error) {



    }
  }





  function openCreatorEditor() {

    if (rarities.length > 49) {
      showError(RARITYCREATELIMITMESSAGE__TEXTLABEL[LANGUAGE]);
      return;
    }

    setEditormode(0);
    setEditorid(0);
    setEditorname('');
    setEditorcolor('1ecc38');
    setEditoropen(1);
  }





  function openEditorEditor(rarity) {
    setEditormode(1);
    setEditorid(rarity.id);
    setEditorname(rarity.name);
    setEditorcolor(preparecolor(rarity.color));
    setEditoropen(1);
  }





  function closeEditor() {
    setEditoropen(0);
  }





  async function onSaveEditor() {

    if (editorname.length < 1) {
      showError(RARITYNAMEEMPTYMESSAGE__TEXTLABEL[LANGUAGE]);
      return;
    }

    if (editormode == 1) {
      await onUpdateRarity(editorid, editorname, editorcolor);
    } else {
      await onCreateRarity(editorname, editorcolor);
    }

    setEditoropen(0);
    onFetchRarities();
  }





  function openColorPicker() {
    var colorinput = document.getElementById('raritycolorinput');
    if (colorinput != null) {
      colorinput.click();
    }
  }





  function openRarityDeleteConfirmation(rarity) {

    if (rarities.length < 2) {
      showError(RARITYDELETEMINIMUMMESSAGE__TEXTLABEL[LANGUAGE]);
      return;
    }

    setRaritydeleteconfirmationid(rarity.id);
    setRaritydeleteconfirmationname(rarity.name);
    setRaritydeleteconfirmationopen(1);
  }

  function closeRarityDeleteConfirmation() {
    setRaritydeleteconfirmationopen(0);
  }

  function confirmRarityDelete() {
    setRaritydeleteconfirmationopen(0);
    onDeleteRarity(raritydeleteconfirmationid);
  }





  useEffect(() => {
    if (isOpen == true) {
      onFetchRarities();
    }
  }, [isOpen, groupId]);





  var editortitletext = CREATERARITYTITLE__TEXTLABEL[LANGUAGE];

  if (editormode == 1) {
    editortitletext = EDITRARITYTITLE__TEXTLABEL[LANGUAGE];
  }

  if (isOpen == false) {
    return null;
  }



  return (
    <div>
      <div onClick = {onClose} style = {{width: '100%', height: '100%', position: 'fixed', top: '0%', left: '0%', backgroundColor: 'var(--color-modal-backdrop)', backdropFilter: 'blur(4px)', zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <div onClick = {(event) => event.stopPropagation()} style = {{backgroundColor: 'var(--bg-surface)', width: '50%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', paddingTop: '2vh', paddingBottom: '2vh', paddingLeft: '2vw', paddingRight: '2vw'}}>

          <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '24px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}><span>{RARITIESSECTION__TEXTLABEL[LANGUAGE]}</span></div>

          <div style = {{width: '100%', height: '50vh', position: 'relative', display: 'flex', flexDirection: 'column', gap: '1vh', alignItems: 'center', marginTop: '2vh', overflowY: 'auto'}}>
            {rarities.map((rarity) => (

              <div key = {'rarity' + rarity.id} style = {{backgroundColor: 'var(--bg-elevated)', width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '1%', paddingTop: '1%', paddingBottom: '1%', paddingLeft: '2%', paddingRight: '2%', borderRadius: '16px'}}>
                <div style = {{width: '80%', position: 'relative', color: 'var(--text-primary)', fontSize: '16px', display: 'flex', fontWeight: 700, alignItems: 'center', justifyContent: 'flex-start'}}><span style = {{whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{rarity.name}</span></div>
                <div style = {{backgroundColor: '#' + rarity.color, height: '32px', aspectRatio: '1 / 1', position: 'relative', borderRadius: '50%'}}></div>
                <div onClick = {() => openEditorEditor(rarity)} style = {{width: '32px', aspectRatio: '1 / 1', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', cursor: 'pointer'}}>
                  <img src = {editicon} style = {{width: '60%', height: '60%'}}/>
                </div>
                <div onClick = {() => openRarityDeleteConfirmation(rarity)} style = {{width: '32px', aspectRatio: '1 / 1', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', cursor: 'pointer'}}>



                  <img src = {deleteicon} style = {{width: '60%', height: '60%'}}/>
                </div>
              </div>

            ))}
          </div>

          <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: '2.5%', marginTop: '2vh'}}>
            <Button onClick = {onClose} style = {{}} variant = "secondary">{CLOSEBUTTON__TEXTLABEL[LANGUAGE]}</Button>
            <Button onClick = {openCreatorEditor} style = {{}} variant = "primary">{NEWRARITYBUTTON__TEXTLABEL[LANGUAGE]}</Button>
          </div>

        </div>
      </div>



      {raritydeleteconfirmationopen == 1 ? (
        <div onClick = {closeRarityDeleteConfirmation} style = {{width: '100%', height: '100%', position: 'fixed', top: '0%', left: '0%', backgroundColor: 'var(--color-modal-backdrop)', backdropFilter: 'blur(4px)', zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <div onClick = {(event) => event.stopPropagation()} style = {{backgroundColor: 'var(--bg-surface)', width: '50%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', paddingTop: '2vh', paddingBottom: '2vh', paddingLeft: '2vw', paddingRight: '2vw'}}>

            <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '24px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}><span>{RARITYDELETECONFIRMATIONTITLE__TEXTLABEL[LANGUAGE]}</span></div>

            <div style = {{width: '100%', position: 'relative', color: 'var(--text-secondary)', fontSize: '16px', display: 'flex', fontWeight: 500, alignItems: 'center', justifyContent: 'center', textAlign: 'center', marginTop: '2vh'}}><span>{RARITYDELETECONFIRMATIONTEXT__TEXTLABEL[LANGUAGE]}<b>{raritydeleteconfirmationname}</b>{RARITYDELETECONFIRMATIONTEXTTEXT__TEXTLABEL[LANGUAGE]}</span></div>

            <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: '2.5%', marginTop: '2vh'}}>
              <Button onClick = {closeRarityDeleteConfirmation} style = {{}} variant = "secondary">{NOBUTTON__TEXTLABEL[LANGUAGE]}</Button>
              <Button onClick = {confirmRarityDelete} style = {{}} variant = "primary">{YESBUTTON__TEXTLABEL[LANGUAGE]}</Button>
            </div>

          </div>
        </div>
      ) : null}





      {editoropen == 1 ? (
        <div onClick = {closeEditor} style = {{width: '100%', height: '100%', position: 'fixed', top: '0%', left: '0%', backgroundColor: 'var(--color-modal-backdrop)', backdropFilter: 'blur(4px)', zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <div onClick = {(event) => event.stopPropagation()} style = {{backgroundColor: 'var(--bg-surface)', width: '50%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', paddingTop: '1vh', paddingBottom: '2vh', paddingLeft: '2vw', paddingRight: '2vw'}}>
            <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '24px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}><span>{editortitletext}</span></div>

            <div style = {{width: '100%', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', display: 'flex', fontWeight: 500, alignItems: 'center', justifyContent: 'flex-start', marginTop: '2vh'}}><span>{NAMELABEL__TEXTLABEL[LANGUAGE]}</span></div>
            <input onChange = {(event) => setEditorname(event.target.value)} style = {{backgroundColor: 'var(--bg-elevated)', width: '50%', height: '5vh', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', borderRadius: '8px', paddingLeft: '1%', marginTop: '1vh'}} value = {editorname} onFocus = {(event) => (event.target.style.border = '2px solid var(--accent)')} onBlur = {(event) => (event.target.style.border = '')}></input>

            <div style = {{width: '100%', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', display: 'flex', fontWeight: 500, alignItems: 'center', justifyContent: 'flex-start', marginTop: '2.5vh'}}><span>{COLORLABEL__TEXTLABEL[LANGUAGE]}</span></div>
            <div onClick = {openColorPicker} style = {{backgroundColor: '#' + editorcolor, width: '64px', height: '64px', position: 'relative', borderRadius: '50%', marginTop: '1vh', cursor: 'pointer'}}></div>
            <input id = "raritycolorinput" type = "color" onChange = {(event) => setEditorcolor(preparecolor(event.target.value))} style = {{display: 'none'}} value = {'#' + editorcolor}/>

            <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: '2.5%', marginTop: '2vh'}}>
              <Button onClick = {closeEditor} style = {{}} variant = "secondary">{CANCELBUTTON__TEXTLABEL[LANGUAGE]}</Button>
              <Button onClick = {onSaveEditor} style = {{}} variant = "primary">{SAVEBUTTON__TEXTLABEL[LANGUAGE]}</Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
