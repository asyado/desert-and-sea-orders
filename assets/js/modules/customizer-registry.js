/* Canonical values live in base/vars.css; the application reads them before restoring overrides. */
export const groups = [
 ['fonts', 'Шрифты', 'Семейства поддерживают кириллицу. Для заголовков Cormorant доступны 500 и 600: они загружены и для курсива.'],
 ['type', 'Типографика', 'Размеры — коэффициенты исходных адаптивных размеров. 1× означает оригинал.'],
 ['colors', 'Цвета', 'Компоненты следуют за палитрой до отдельного переопределения.'],
 ['buttons', 'Кнопки', 'Настройки общие для кнопок; цвета светлых кнопок задаются отдельно.'],
 ['cards', 'Карточки и поверхности', 'Скругление и отступы добавляются к исходным. Тени по умолчанию выключены. Для видимой тени увеличьте её интенсивность и размытие.'],
 ['layout', 'Компоновка', 'Отступы и размеры ограничиваются на мобильных экранах.'],
 ['hero', 'Hero', 'Подпись остаётся над фотографией. Её повороту резервируется место.'],
 ['images', 'Изображения', 'Пропорции и кадрирование — для карточек зёрен. Карта всегда показывается целиком.']
];
export const fonts = [
 {label: 'Cormorant Garamond', value: '"Cormorant Garamond", Georgia, serif', weights: [400,500,600]},
 {label: 'Manrope', value: '"Manrope", Arial, sans-serif', weights: [400,500,600,700]},
 {label: 'Georgia (системный)', value: 'Georgia, "Times New Roman", serif', weights: [400,700]},
 {label: 'Arial (системный)', value: 'Arial, Helvetica, sans-serif', weights: [400,700]},
 {label: 'Times New Roman (системный)', value: '"Times New Roman", Georgia, serif', weights: [400,700]},
 {label: 'Courier New (системный)', value: '"Courier New", monospace', weights: [400,700]}
];
const parameters = [];
function number(id, group, label, variable, unit, min, max, step = 1) {
 parameters.push({id,group,label,type:'number',variable:'--'+variable,unit,min,max,step});
}
function select(id, group, label, variable, options) {
 parameters.push({id,group,label,type:'select',variable:'--'+variable,unit:'',options});
}
function color(id, label, variable, group = 'colors') {
 parameters.push({id,group,label,type:'color',variable:'--'+variable,unit:''});
}
for (const [role,label,variable] of [['heading','Заголовки','display'], ['body','Основной текст','body']]) {
 select(role+'-font','fonts',label+': семейство',variable,fonts.map(f=>[f.value,f.label]));
 select(role+'-weight','fonts',label+': насыщенность',role+'-weight', [400,500,600,700].map(w=>[w,String(w)]));
 number(role+'-scale','fonts',label+': размер',role+'-scale','×',0.65,1.6,0.01);
 number(role+'-line','fonts',label+': интерлиньяж',role+'-line','',0.85,2.4,0.01);
 number(role+'-tracking','fonts',label+': трекинг',role+'-tracking','em',-0.08,0.2,0.005);
}
for (const [id,label] of [['h1','H1'],['h2','H2'],['h3','H3'],['lead','Вводные абзацы'],['caption','Подписи и надзаголовки'],['nav','Навигация'],['button','Текст кнопок']]) {
 number(id+'-scale','type',label+': размер',id+'-scale','×',0.65,1.7,0.01);
}
number('h1-line','type','H1: интерлиньяж','h1-line','×',0.9,1.8,0.01);
number('h2-line','type','H2: интерлиньяж','h2-line','×',0.9,1.8,0.01);
number('h3-line','type','H3: интерлиньяж','h3-line','',0.85,2,0.01);
number('h3-tracking','type','H3: трекинг','h3-tracking','em',-0.08,0.2,0.005);
number('lead-line','type','Вводный текст: интерлиньяж','lead-line','',1,2.5,0.01);
number('lead-tracking','type','Вводный текст: трекинг','lead-tracking','em',-0.04,0.2,0.005);
select('caption-weight','type','Подписи: насыщенность','caption-weight',[400,500,600,700].map(w=>[w,String(w)]));
select('nav-weight','type','Навигация: насыщенность','nav-weight',[400,500,600,700].map(w=>[w,String(w)]));
number('caption-tracking','type','Подписи: трекинг','caption-tracking','em',0,0.3,0.005);
number('nav-tracking','type','Навигация: трекинг','nav-tracking','em',0,0.2,0.005);
number('text-width','type','Ширина вводного текста','text-width','rem',16,60,0.5);
number('heading-gap','type','Доп. отступ после заголовка','heading-gap','rem',0,4,0.1);
number('paragraph-gap','type','Отступ между абзацами','paragraph-gap','rem',0,3,0.1);
for (const [id,label,v] of [
 ['accent','Основной акцент','aqua-deep'], ['accent-second','Дополнительный акцент','aqua'],
 ['page','Фон страницы','paper'],['text','Основной текст','ink'],['muted','Вторичный текст','ink-muted'],
 ['light','Светлая поверхность','aqua-soft'],['dark','Тёмная поверхность','aqua-dark'],
 ['menu','Фон секции меню','cafe-bg'],['homeware','Фон секции посуды','homeware-bg'],['contacts','Фон контактов','contacts-bg'],
 ['line','Границы и разделители','line'],['light-line','Разделители контактов','light-line'],['menu-line','Разделители меню','menu-panel-line']
]) color(id,label,v);
// 'inherit' is displayed using the computed link color but remains inherited until explicitly edited.
color('link','Цвет ссылок','link-color');
for (const [id,label,v] of [
 ['button-bg','Основная: фон','button-primary-bg'],['button-color','Основная: текст','button-primary-color'],
 ['button-hover','Основная: фон при наведении','button-primary-hover-bg'],['button-hover-color','Основная: текст при наведении','button-primary-hover-color'],
 ['light-button-bg','Светлая: фон','button-light-bg'],['light-button-color','Светлая: текст','button-light-color'],
 ['light-button-hover','Светлая: фон при наведении','button-light-hover-bg'],['light-button-hover-color','Светлая: текст при наведении','button-light-hover-color']
]) color(id,label,v,'buttons');
select('button-weight','buttons','Насыщенность текста','button-weight',[400,500,600,700].map(w=>[w,String(w)]));
number('button-tracking','buttons','Межбуквенный интервал','button-tracking','em',0,0.2,0.005);
number('button-pad-y','buttons','Отступ по вертикали','button-pad-y','rem',0.25,2,0.05);
number('button-pad-x','buttons','Отступ по горизонтали','button-pad-x','rem',0.5,3,0.05);
number('button-height','buttons','Минимальная высота','button-height','rem',2.5,5,0.1);
number('button-radius','buttons','Скругление','radius-pill','rem',0,99,0.5);
number('button-border','buttons','Толщина границы','button-border-width','px',0,5,0.5);
number('button-shadow-y','buttons','Смещение тени','button-shadow-y','px',0,12);
number('button-shadow-blur','buttons','Размытие тени','button-shadow-blur','px',0,40);
number('button-shadow-alpha','buttons','Интенсивность тени','button-shadow-alpha','',0,0.5,0.01);
number('card-round','cards','Доп. скругление','card-round','rem',0,3,0.1);
number('card-padding','cards','Доп. внутренние отступы','card-padding','rem',0,2,0.1);
number('card-border','cards','Толщина границы','card-border-width','px',0,6,0.5);
color('card-line','Цвет границы','card-border-color','cards');
color('card-bg','Фон панелей меню','menu-panel-bg','cards');
for (const [id,label,min,max] of [['x','Смещение тени X',-20,20],['y','Смещение тени Y',0,20],['blur','Размытие тени',0,60]]) number('card-shadow-'+id,'cards',label,'card-shadow-'+id,'px',min,max);
number('card-shadow-alpha','cards','Прозрачность тени','card-shadow-alpha','',0,0.5,0.01);
number('container','layout','Максимальная ширина','container','rem',40,110,1);
for (const [id,label,v] of [['gutter','Боковые поля','gutter-scale'],['section','Отступы секций','section-scale'],['columns','Между колонками','column-scale'],['card-gap','Промежутки карточек','card-gap-scale']]) number(id,'layout',label,v,'×',0.5,1.8,0.05);
select('density','layout','Общая плотность','density',[[0.8,'Компактно'],[1,'Стандартно'],[1.2,'Просторно']]);
number('hero-ratio','hero','Доля текстовой колонки','hero-ratio','',0.7,1.6,0.02);
number('hero-gap','hero','Между колонками','hero-gap-scale','×',0.5,1.5,0.05);
number('hero-image','hero','Высота фотографии','hero-image-scale','×',0.6,1.3,0.05);
number('hero-radius','hero','Верхнее скругление фото','hero-radius','rem',0,16,0.5);
number('hero-radius-bottom','hero','Нижнее скругление фото','hero-radius-bottom','rem',0,4,0.1);
number('hero-crop-x','hero','Кадрирование X','hero-crop-x','%',0,100);
number('hero-crop-y','hero','Кадрирование Y','hero-crop-y','%',0,100);
number('tile-size','hero','Размер плитки','hero-tile-size','rem',0.6,5,0.1);
number('tile-alpha','hero','Контраст линий сетки','hero-grid-alpha','',0,0.8,0.01);
number('label-size','hero','Размер подписи','hero-label-scale','×',0.7,1.5,0.05);
number('label-angle','hero','Наклон подписи','hero-label-angle','deg',-20,20,1);
select('sun','hero','Декоративное солнце','hero-sun-opacity',[[1,'Показать'],[0,'Скрыть']]);
select('waves','hero','Декоративные волны','hero-waves-opacity',[[1,'Показать'],[0,'Скрыть']]);
number('image-radius','images','Скругление фото зёрен','image-radius','rem',0,5,0.1);
number('image-ratio','images','Пропорции фото зёрен','image-ratio-scale','×',0.6,1.8,0.05);
select('image-fit','images','Заполнение фотографий','image-fit',[['cover','Заполнить (cover)'],['contain','Целиком (contain)']]);
number('image-x','images','Кадрирование фото зёрен X','image-x','%',0,100);
number('image-y','images','Кадрирование фото зёрен Y','image-y','%',0,100);
export const registry = parameters;
