import './android'
import {createRoot} from 'react-dom/client'
import Page from './page'
const root=createRoot(document.getElementById('root')!)
root.render(<Page/>)
