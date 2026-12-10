import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import "./components/ui/ui.css";
import App from "./App.tsx";
import { LimiteDeErro } from "./components/comum/LimiteDeErro";
import { ConfiguracoesProvider } from "./state/ConfiguracoesProvider";
import { Web3Provider } from "./state/Web3Provider";
import { aplicarTema } from "./tema";

aplicarTema(document.documentElement);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LimiteDeErro>
      <Web3Provider>
        <ConfiguracoesProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </ConfiguracoesProvider>
      </Web3Provider>
    </LimiteDeErro>
  </StrictMode>,
);
