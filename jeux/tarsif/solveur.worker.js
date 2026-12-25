import { indice } from "./regles.js";
self.onmessage = ({ data }) => self.postMessage(indice(data, 60000));
