import {useState, useEffect} from 'react';
import {getApiBaseUrl} from '../../constants/api.constants.js';
import {getOrCreateBrowserId} from '../../auth/browserIdStorage.js';
import {READLANGUAGECOOKIE} from '../../utils/LANGUAGECOOKIE.js';
import {publicIconPath} from '../../utils/publicAssetUrl.js';
import Button from '../../components/ui/Button/Button.jsx';
import {useToast} from '../../components/ui/index.js';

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
var nextpageicon;
if (theme == 'dark') {
  nextpageicon = publicIconPath('chevron-right-svgrepo-com.svg');
} else if (theme == 'light') {
  nextpageicon = publicIconPath('chevron-right-svgrepo-com-light.svg');
}
var previouspageicon;
if (theme == 'dark') {
  previouspageicon = publicIconPath('chevron-left-svgrepo-com.svg');
} else if (theme == 'light') {
  previouspageicon = publicIconPath('chevron-left-svgrepo-com-light.svg');
}
var firstpageicon;
if (theme == 'dark') {
  firstpageicon = publicIconPath('chevron-left-double-svgrepo-com.svg');
} else if (theme == 'light') {
  firstpageicon = publicIconPath('chevron-left-double-svgrepo-com-light.svg');
}
var lastpageicon;
if (theme == 'dark') {
  lastpageicon = publicIconPath('chevron-right-double-svgrepo-com.svg');
} else if (theme == 'light') {
  lastpageicon = publicIconPath('chevron-right-double-svgrepo-com-light.svg');
}





const PAGESIZE = 10;

const TEMPLATENAMEMAXLENGTH = 64;

const TEMPLATEDESCRIPTIONMAXLENGTH = 500;

const TEMPLATESSECTION__TEXTLABEL = {
  polish: 'Szablony grup',
  english: 'Group templates'
};

const EDITTEMPLATETITLE__TEXTLABEL = {
  polish: 'Edytuj szablon',
  english: 'Edit template'
};

const NAMELABEL__TEXTLABEL = {
  polish: 'Nazwa szablonu',
  english: 'Template name'
};

const DESCRIPTIONLABEL__TEXTLABEL = {
  polish: 'Opis szablonu',
  english: 'Template description'
};

const SAVEBUTTON__TEXTLABEL = {
  polish: 'Zapisz',
  english: 'Save'
};

const CANCELBUTTON__TEXTLABEL = {
  polish: 'Anuluj',
  english: 'Cancel'
};

const TEMPLATEDELETECONFIRMATIONTITLE__TEXTLABEL = {
  polish: 'Potwierdzenie usunięcia szablonu',
  english: 'Template deletion confirmation'
};

const TEMPLATEDELETECONFIRMATIONTEXT__TEXTLABEL = {
  polish: 'Czy na pewno usunąć szablon: ',
  english: 'Are you sure you want to delete the template: '
};

const TEMPLATEDELETECONFIRMATIONTEXTTEXT__TEXTLABEL = {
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

const PUBLICYES__TEXTLABEL = {
  polish: 'Publiczny',
  english: 'Public'
};

const PUBLICNO__TEXTLABEL = {
  polish: 'Prywatny',
  english: 'Private'
};

const IDLABEL__TEXTLABEL = {
  polish: 'Identyfikator',
  english: 'Identifier'
};

const NAMETOOSHORT__TEXTLABEL = {
  polish: 'Nazwa szablonu jest za krótka.',
  english: 'The template name is too short.'
};

const NAMETOOLONG__TEXTLABEL = {
  polish: 'Nazwa szablonu jest za długa.',
  english: 'The template name is too long.'
};

const DESCRIPTIONTOOSHORT__TEXTLABEL = {
  polish: 'Opis szablonu jest za krótki.',
  english: 'The template description is too short.'
};

const DESCRIPTIONTOOLONG__TEXTLABEL = {
  polish: 'Opis szablonu jest za długi.',
  english: 'The template description is too long.'
};

function preparedate(data) {
  if (data == null || data == '') {
    return '';
  }
  var date = new Date(data);
  var year = date.getFullYear();
  var month = date.getMonth() + 1;
  var day = date.getDate();
  var monthtext = '' + month;
  var daytext = '' + day;
  if (month < 10) {
    monthtext = '0' + month;
  }
  if (day < 10) {
    daytext = '0' + day;
  }
  return year + '-' + monthtext + '-' + daytext;
}

function preparetime(data) {
  if (data == null || data == '') {
    return '';
  }
  var date = new Date(data);
  var hours = date.getHours();
  var minutes = date.getMinutes();
  var hourstext = '' + hours;
  var minutestext = '' + minutes;
  if (hours < 10) {
    hourstext = '0' + hours;
  }
  if (minutes < 10) {
    minutestext = '0' + minutes;
  }
  return hourstext + ':' + minutestext;
}

function concatenateexpiration(data) {
  if (data == null || data == '') {
    return '- - -';
  }
  return preparedate(data);
}


function preparepublic(data, language) {
  if (data == true) {
    return PUBLICYES__TEXTLABEL[language];
  }
  return PUBLICNO__TEXTLABEL[language];
}

export default function CourseManagementContentContent() {

  const {showSuccess, showError} = useToast();

  const [LANGUAGE] = useState(READLANGUAGECOOKIE);

  const [templates, setTemplates] = useState([]);
  const [templatestotal, setTemplatestotal] = useState(0);
  const [currentpageindex, setCurrentpageindex] = useState(0);

  const [templatedeleteconfirmationopen, setTemplatedeleteconfirmationopen] = useState(0);
  const [templatedeleteconfirmationid, setTemplatedeleteconfirmationid] = useState(0);
  const [templatedeleteconfirmationname, setTemplatedeleteconfirmationname] = useState('');



  const [editoropen, setEditoropen] = useState(0);
  const [editorid, setEditorid] = useState(0);
  const [editorname, setEditorname] = useState('');
  const [editordescription, setEditordescription] = useState('');





  async function onFetchTemplates() {


    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const offset = currentpageindex * PAGESIZE;
      const url = base + '/admin/group-templates?limit=' + PAGESIZE + '&offset=' + offset;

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


      const receivedtemplates = [];

      let i = 0;

      while (i < receiveddata.items.length) {

        receivedtemplates.push({
          id: receiveddata.items[i].id,
          name: receiveddata.items[i].name,
          description: receiveddata.items[i].description,
          isPublic: receiveddata.items[i].isPublic,
          organizationId: receiveddata.items[i].organizationId,
          baseGroupId: receiveddata.items[i].baseGroupId,
          groupName: receiveddata.items[i].groupName,
          groupSubjectName: receiveddata.items[i].groupSubjectName,
          creatorAccountId: receiveddata.items[i].creatorAccountId,
          creatorNickname: receiveddata.items[i].creatorNickname,
          creatorLegalName: receiveddata.items[i].creatorLegalName,
          creatorDisplayName: receiveddata.items[i].creatorDisplayName,
          createdAt: receiveddata.items[i].createdAt,
          publishedAt: receiveddata.items[i].publishedAt
        });

        i = i + 1;
      }

      setTemplates(receivedtemplates);
      setTemplatestotal(receiveddata.total);

    } catch (error) {



    }
  }





  async function onFetchTemplate(templateId) {


    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/admin/group-templates/' + templateId;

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

      if (receiveddata.name == null) {
        setEditorname('');
      } else {
        setEditorname(receiveddata.name);
      }

      if (receiveddata.description == null) {
        setEditordescription('');
      } else {
        setEditordescription(receiveddata.description);
      }

    } catch (error) {

    }
  }






  async function onUpdateTemplate(templateId, name, description) {


    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/admin/group-templates/' + templateId;

      const bodydata = {
        name: name,
        description: description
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





  async function onDeleteTemplate(templateId) {


    try {

      const base = getApiBaseUrl();
      const browserid = getOrCreateBrowserId();

      const url = base + '/admin/group-templates/' + templateId;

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



      onFetchTemplates();

    } catch (error) {



    }
  }





  async function openEditorEditor(template) {
    setEditorid(template.id);
    setEditorname(template.name);

    if (template.description == null) {
      setEditordescription('');
    } else {
      setEditordescription(template.description);
    }

    setEditoropen(1);

    await onFetchTemplate(template.id);
  }





  function closeEditor() {
    setEditoropen(0);
  }


  async function onSaveEditor() {
    if (editorname.length < 1) {
      showError(NAMETOOSHORT__TEXTLABEL[LANGUAGE]);
      return;
    }
    if (editorname.length > TEMPLATENAMEMAXLENGTH) {
      showError(NAMETOOLONG__TEXTLABEL[LANGUAGE]);
      return;
    }
    if (editordescription.length < 1) {
      showError(DESCRIPTIONTOOSHORT__TEXTLABEL[LANGUAGE]);
      return;
    }
    if (editordescription.length > TEMPLATEDESCRIPTIONMAXLENGTH) {
      showError(DESCRIPTIONTOOLONG__TEXTLABEL[LANGUAGE]);
      return;
    }

    await onUpdateTemplate(editorid, editorname, editordescription);

    setEditoropen(0);
    onFetchTemplates();
  }




  function openTemplateDeleteConfirmation(template) {
    setTemplatedeleteconfirmationid(template.id);
    setTemplatedeleteconfirmationname(template.name);
    setTemplatedeleteconfirmationopen(1);
  }

  function closeTemplateDeleteConfirmation() {
    setTemplatedeleteconfirmationopen(0);
  }

  function confirmTemplateDelete() {
    setTemplatedeleteconfirmationopen(0);
    onDeleteTemplate(templatedeleteconfirmationid);
  }





  function firstpage() {
    if (currentpageindex > 0) {
      setCurrentpageindex(0);
    }
  }

  function previouspage() {
    if (currentpageindex > 0) {
      setCurrentpageindex(currentpageindex - 1);
    }
  }

  function nextpage() {
    var lastpage = Math.ceil(templatestotal / PAGESIZE) - 1;
    if (lastpage < 0) {
      lastpage = 0;
    }
    if (currentpageindex < lastpage) {
      setCurrentpageindex(currentpageindex + 1);
    }
  }

  function lastpage() {
    var lastpageindex = Math.ceil(templatestotal / PAGESIZE) - 1;
    if (lastpageindex < 0) {
      lastpageindex = 0;
    }
    if (currentpageindex < lastpageindex) {
      setCurrentpageindex(lastpageindex);
    }
  }





  useEffect(() => {
    onFetchTemplates();
  }, []);

  useEffect(() => {
    onFetchTemplates();
  }, [currentpageindex]);







  var currentpagenumber = currentpageindex + 1;
  var lastpageindex = Math.ceil(templatestotal / PAGESIZE) - 1;

  if (lastpageindex < 0) {
    lastpageindex = 0;
  }



  return (
    <div>
      <div>
        <div style = {{width: '98%', height: '7%', position: 'absolute', top: '1vh', left: '1%', color: 'var(--text-primary)', fontSize: '28px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start', paddingLeft: '1%'}}><span>{TEMPLATESSECTION__TEXTLABEL[LANGUAGE]}</span></div>

        <div style = {{width: '98%', top: '9vh', position: 'absolute', left: '1%', display: 'flex', flexDirection: 'column', gap: '1vh', alignItems: 'center', paddingBottom: '1vh'}}>
          <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'column', gap: '1vh', alignItems: 'center', paddingBottom: '1vh'}}>
            <div style = {{width: '98%', height: '10vh', position: 'relative', top: '2%', left: '1%', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: '2%'}}>
              <div onClick = {firstpage} style = {{backgroundColor: 'var(--bg-surface)', height: '40px', aspectRatio: '1 / 1', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', cursor: currentpageindex > 0 ? 'pointer' : 'default', opacity: currentpageindex > 0 ? 1 : 0.5}}>
                <img src = {firstpageicon} style = {{width: '50%', height: '50%'}}/>
              </div>
              <div onClick = {previouspage} style = {{backgroundColor: 'var(--bg-surface)', height: '40px', aspectRatio: '1 / 1', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', cursor: currentpageindex > 0 ? 'pointer' : 'default', opacity: currentpageindex > 0 ? 1 : 0.5}}>
                <img src = {previouspageicon} style = {{width: '50%', height: '50%'}}/>
              </div>
              <div style = {{backgroundColor: 'var(--bg-surface)', height: '40px', aspectRatio: '1 / 1', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', color: 'var(--text-primary)', fontSize: '18px', fontWeight: 900}}><span>{currentpagenumber}</span></div>
              <div onClick = {nextpage} style = {{backgroundColor: 'var(--bg-surface)', height: '40px', aspectRatio: '1 / 1', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', cursor: currentpageindex < lastpageindex ? 'pointer' : 'default', opacity: currentpageindex < lastpageindex ? 1 : 0.5}}>
                <img src = {nextpageicon} style = {{width: '50%', height: '50%'}}/>
              </div>
              <div onClick = {lastpage} style = {{backgroundColor: 'var(--bg-surface)', height: '40px', aspectRatio: '1 / 1', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', cursor: currentpageindex < lastpageindex ? 'pointer' : 'default', opacity: currentpageindex < lastpageindex ? 1 : 0.5}}>
                <img src = {lastpageicon} style = {{width: '50%', height: '50%'}}/>
              </div>
            </div>
            {templates.map((template) => (

              <div key = {'template' + template.id} style = {{backgroundColor: 'var(--bg-surface)', width: '80%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'flex-start', paddingTop: '1%', paddingBottom: '1%', paddingLeft: '1%', paddingRight: '1%', borderLeft: '6px solid var(--color-accent)', borderRadius: '16px'}}>
                <div style = {{width: '90%', position: 'relative', display: 'flex', flexDirection: 'column', gap: '0.5vh', paddingLeft: '1%'}}>
                  <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'}}>
                    <div style = {{width: '70%', position: 'relative', color: 'var(--text-primary)', fontSize: '18px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'flex-start'}}><span style = {{whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{template.name}</span></div>
                    <div style = {{width: '30%', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', display: 'flex', fontWeight: 500, alignItems: 'center', justifyContent: 'flex-end'}}><span>{concatenateexpiration(template.createdAt)}, {concatenateexpiration(template.publishedAt)}</span></div>
                  </div>
                  <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '2%', marginTop: '1vh'}}>
                    <div style = {{backgroundColor: 'var(--color-accent-2)', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'center', borderRadius: '8px', paddingLeft: '1%', paddingRight: '1%'}}><span>{preparepublic(template.isPublic, LANGUAGE)}</span></div>

                    <div style = {{backgroundColor: 'var(--color-accent-2)', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', display: 'flex', fontWeight: 500, alignItems: 'center', justifyContent: 'center', borderRadius: '8px', paddingLeft: '1%', paddingRight: '1%', paddingTop: '0.25%', paddingBottom: '0.25%'}}><span>{template.groupSubjectName}</span></div>

                    <div style = {{backgroundColor: 'var(--color-accent-2)', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', display: 'flex', fontWeight: 500, alignItems: 'center', justifyContent: 'center', borderRadius: '8px', paddingLeft: '1%', paddingRight: '1%', paddingTop: '0.25%', paddingBottom: '0.25%'}}><span>{template.groupName}</span></div>
                  </div>
                  <div style = {{width: '100%', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', display: 'flex', fontWeight: 500, alignItems: 'flex-start', justifyContent: 'flex-start'}}><span style = {{display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 4, overflow: 'hidden', marginTop: '1vh'}}>{template.description}</span></div>

                  <div style = {{backgroundColor: 'var(--color-accent-2)', width: 'max-content', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', display: 'flex', fontWeight: 500, alignItems: 'center', justifyContent: 'flex-start', borderRadius: '8px', paddingLeft: '1%', paddingRight: '1%', paddingTop: '0.25%', paddingBottom: '0.25%', marginTop: '1vh'}}><span>{template.creatorDisplayName}</span></div>

                </div>
                <div style = {{width: '10%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: '5%', alignSelf: 'stretch'}}>
                  <div onClick = {() => openEditorEditor(template)} style = {{width: '32px', aspectRatio: '1 / 1', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', cursor: 'pointer'}}>
                    <img src = {editicon} style = {{width: '60%', height: '60%'}}/>
                  </div>
                  <div onClick = {() => openTemplateDeleteConfirmation(template)} style = {{width: '32px', aspectRatio: '1 / 1', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', cursor: 'pointer'}}>



                    <img src = {deleteicon} style = {{width: '60%', height: '60%'}}/>
                  </div>
                </div>
              </div>

            ))}

          </div>




        </div>
      </div>




      {templatedeleteconfirmationopen == 1 ? (
        <div onClick = {closeTemplateDeleteConfirmation} style = {{width: '100%', height: '100%', position: 'fixed', top: '0%', left: '0%', backgroundColor: 'var(--color-modal-backdrop)', backdropFilter: 'blur(4px)', zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <div onClick = {(event) => event.stopPropagation()} style = {{backgroundColor: 'var(--bg-surface)', width: '50%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', paddingTop: '2vh', paddingBottom: '2vh', paddingLeft: '2vw', paddingRight: '2vw'}}>

            <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '24px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}><span>{TEMPLATEDELETECONFIRMATIONTITLE__TEXTLABEL[LANGUAGE]}</span></div>

            <div style = {{width: '100%', position: 'relative', color: 'var(--text-secondary)', fontSize: '16px', display: 'flex', fontWeight: 500, alignItems: 'center', justifyContent: 'center', textAlign: 'center', marginTop: '2vh'}}><span>{TEMPLATEDELETECONFIRMATIONTEXT__TEXTLABEL[LANGUAGE]}<b>{templatedeleteconfirmationname}</b>{TEMPLATEDELETECONFIRMATIONTEXTTEXT__TEXTLABEL[LANGUAGE]}</span></div>

            <div style = {{width: '100%', position: 'relative', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: '2.5%', marginTop: '2vh'}}>
              <Button onClick = {closeTemplateDeleteConfirmation} style = {{}} variant = "secondary">{NOBUTTON__TEXTLABEL[LANGUAGE]}</Button>
              <Button onClick = {confirmTemplateDelete} style = {{}} variant = "primary">{YESBUTTON__TEXTLABEL[LANGUAGE]}</Button>
            </div>

          </div>
        </div>
      ) : null}





      {editoropen == 1 ? (
        <div onClick = {closeEditor} style = {{width: '100%', height: '100%', position: 'fixed', top: '0%', left: '0%', backgroundColor: 'var(--color-modal-backdrop)', backdropFilter: 'blur(4px)', zIndex: 999999, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <div onClick = {(event) => event.stopPropagation()} style = {{backgroundColor: 'var(--bg-surface)', width: '50%', position: 'relative', borderRadius: '16px', display: 'flex', flexDirection: 'column', paddingTop: '1vh', paddingBottom: '2vh', paddingLeft: '2vw', paddingRight: '2vw'}}>
            <div style = {{width: '100%', position: 'relative', color: 'var(--text-primary)', fontSize: '24px', display: 'flex', fontWeight: 900, alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}><span>{EDITTEMPLATETITLE__TEXTLABEL[LANGUAGE]}</span></div>

            <div style = {{width: '100%', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', display: 'flex', fontWeight: 500, alignItems: 'center', justifyContent: 'flex-start', marginTop: '2vh'}}><span>{NAMELABEL__TEXTLABEL[LANGUAGE]}</span></div>
            <input onChange = {(event) => setEditorname(event.target.value)} style = {{backgroundColor: 'var(--bg-elevated)', width: '100%', height: '5vh', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', borderRadius: '8px', paddingLeft: '1%', marginTop: '1vh'}} value = {editorname} onFocus = {(event) => (event.target.style.border = '2px solid var(--accent)')} onBlur = {(event) => (event.target.style.border = '')}></input>

            <div style = {{width: '100%', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', display: 'flex', fontWeight: 500, alignItems: 'center', justifyContent: 'flex-start', marginTop: '2.5vh'}}><span>{DESCRIPTIONLABEL__TEXTLABEL[LANGUAGE]}</span></div>
            <textarea onChange = {(event) => setEditordescription(event.target.value)} style = {{backgroundColor: 'var(--bg-elevated)', width: '100%', height: '15vh', position: 'relative', color: 'var(--text-secondary)', fontSize: '14px', borderRadius: '8px', paddingTop: '0.5%', paddingLeft: '1%', marginTop: '1vh', resize: 'none'}} value = {editordescription} onFocus = {(event) => (event.target.style.border = '2px solid var(--accent)')} onBlur = {(event) => (event.target.style.border = '')}></textarea>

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
