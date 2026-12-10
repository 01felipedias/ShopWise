(function () {
    const chaveLegada = "carrinho";
    let itens = [];
    let versao = 0;
    let contaId = null;
    let carregado = false;
    let inicializando = null;
    let filaAlteracoes = Promise.resolve();

    function clienteAtual() {
        try {
            const cliente = JSON.parse(localStorage.getItem("shopwise_cliente") || "null");
            const id = Number(cliente?.id);
            return Number.isSafeInteger(id) && id > 0 ? id : null;
        } catch (_) {
            return null;
        }
    }

    function chaveCache(id) {
        return `shopwise_carrinho_cliente_${id}`;
    }

    function lerCarrinhoLocal() {
        try {
            const valor = JSON.parse(localStorage.getItem(chaveLegada) || "[]");
            return Array.isArray(valor) ? valor : [];
        } catch (_) {
            return [];
        }
    }

    function salvarCache() {
        if (contaId) localStorage.setItem(chaveCache(contaId), JSON.stringify(itens));
        else localStorage.setItem(chaveLegada, JSON.stringify(itens));
        window.dispatchEvent(new CustomEvent("shopwise:carrinho-atualizado", { detail: { itens: [...itens] } }));
    }

    function atualizar(dados, locais = []) {
        const referencias = new Map([
            ...itens.map(item => [Number(item.id), item]),
            ...locais.map(item => [Number(item.id), item]),
        ]);
        itens = (Array.isArray(dados.itens) ? dados.itens : []).map(item => {
            const local = referencias.get(Number(item.id)) || {};
            return { ...local, ...item, img: local.img || item.imagem || null };
        });
        versao = Number(dados.versao || 0);
        carregado = true;
        salvarCache();
        return [...itens];
    }

    async function requisitar(method, body) {
        const resposta = await shopwiseFetch("/api/sacola/", {
            method,
            headers: body ? { "Content-Type": "application/json" } : { Accept: "application/json" },
            body: body ? JSON.stringify(body) : undefined,
        });
        const dados = await resposta.json().catch(() => ({}));
        if (!resposta.ok && resposta.status !== 409) {
            const erro = new Error(dados.erro || "Não foi possível sincronizar o carrinho.");
            erro.status = resposta.status;
            throw erro;
        }
        return { resposta, dados };
    }

    function combinar(local, remoto) {
        const porId = new Map();
        for (const item of remoto) porId.set(Number(item.id), { ...item });
        for (const item of local) {
            const id = Number(item.id);
            if (!Number.isSafeInteger(id) || id <= 0) continue;
            const atual = porId.get(id);
            const quantidade = Math.max(1, Number(item.quantidade || 1));
            if (atual) atual.quantidade = Number(atual.quantidade || 1) + quantidade;
            else porId.set(id, { ...item, id, quantidade });
        }
        return [...porId.values()];
    }

    async function gravarNoServidor(lista, baseVersao, reaplicar) {
        let candidato = lista;
        let esperado = baseVersao;
        for (let tentativa = 0; tentativa < 3; tentativa += 1) {
            const { resposta, dados } = await requisitar("PUT", {
                versao: esperado,
                itens: candidato.map(item => ({ produto_id: Number(item.id), quantidade: Number(item.quantidade || 1) })),
            });
            if (resposta.status !== 409) return atualizar(dados, candidato);

            // Outra tela ou dispositivo alterou a sacola. Reaplica a intenção local
            // sobre a versão atual antes de tentar novamente.
            esperado = Number(dados.versao || 0);
            versao = esperado;
            itens = Array.isArray(dados.itens) ? dados.itens.map(item => {
                const anterior = itens.find(local => Number(local.id) === Number(item.id)) || {};
                return { ...anterior, ...item, img: anterior.img || item.imagem || null };
            }) : [];
            candidato = reaplicar ? reaplicar(itens.map(item => ({ ...item }))) : candidato;
            salvarCache();
        }
        throw new Error("O carrinho mudou em outro dispositivo. Atualize a página e tente novamente.");
    }

    async function iniciar() {
        const idAtual = clienteAtual();
        if (carregado && contaId === idAtual) return [...itens];
        if (inicializando) return inicializando;
        inicializando = (async () => {
            contaId = clienteAtual();
            if (!contaId) {
                itens = lerCarrinhoLocal();
                versao = 0;
                carregado = true;
                return [...itens];
            }

            const cache = (() => {
                try {
                    const valor = JSON.parse(localStorage.getItem(chaveCache(contaId)) || "[]");
                    return Array.isArray(valor) ? valor : [];
                } catch (_) { return []; }
            })();
            itens = cache;
            carregado = false;

            const { dados } = await requisitar("GET");
            if (Number(dados.cliente_id) !== contaId) throw new Error("A conta do carrinho não corresponde à sessão atual.");
            itens = Array.isArray(dados.itens) ? dados.itens : [];
            versao = Number(dados.versao || 0);
            carregado = true;

            const marcadorMigracao = `shopwise_carrinho_migrado_${contaId}`;
            const legado = lerCarrinhoLocal();
            if (!localStorage.getItem(marcadorMigracao) && legado.length) {
                const importar = window.confirm("Encontramos itens salvos neste navegador. Deseja combiná-los com o carrinho desta conta para também acessá-los no mobile? Se escolher Não, usaremos o carrinho da conta e apagaremos a cópia local antiga.");
                if (importar) {
                    const mesclarLegado = atual => combinar(legado, atual);
                    itens = await gravarNoServidor(mesclarLegado(itens), versao, mesclarLegado);
                }
                localStorage.setItem(marcadorMigracao, "1");
                localStorage.removeItem(chaveLegada);
                salvarCache();
            } else {
                salvarCache();
            }
            return [...itens];
        })().finally(() => { inicializando = null; });
        return inicializando;
    }

    async function alterarAgora(transformar) {
        await iniciar();
        const anterior = itens.map(item => ({ ...item }));
        const proximo = transformar(itens.map(item => ({ ...item })));
        if (!contaId) {
            itens = proximo;
            salvarCache();
            return [...itens];
        }

        try {
            const resposta = await gravarNoServidor(proximo, versao, transformar);
            return resposta;
        } catch (erro) {
            itens = anterior;
            salvarCache();
            throw erro;
        }
    }

    function alterar(transformar) {
        const executar = () => alterarAgora(transformar);
        const resultado = filaAlteracoes.then(executar, executar);
        filaAlteracoes = resultado.then(() => undefined, () => undefined);
        return resultado;
    }

    async function adicionar(produto) {
        const estoque = Number(produto.estoque || 0);
        return alterar(lista => {
            const existente = lista.find(item => Number(item.id) === Number(produto.id));
            if (existente) {
                if (Number(existente.quantidade || 1) < estoque) existente.quantidade = Number(existente.quantidade || 1) + 1;
                if (produto.imagem) existente.imagem = produto.imagem;
                if (produto.img || produto.imagem) existente.img = produto.img || produto.imagem;
            } else if (estoque > 0) {
                lista.push({ ...produto, quantidade: 1 });
            }
            return lista;
        });
    }

    async function definirQuantidade(id, quantidade) {
        return alterar(lista => {
            const item = lista.find(produto => Number(produto.id) === Number(id));
            if (!item) return lista;
            const nova = Math.floor(Number(quantidade));
            if (nova <= 0) return lista.filter(produto => Number(produto.id) !== Number(id));
            item.quantidade = Math.min(nova, Number(item.estoque || nova));
            return lista;
        });
    }

    async function remover(id) {
        return alterar(lista => lista.filter(item => Number(item.id) !== Number(id)));
    }

    async function limpar() {
        return alterar(() => []);
    }

    function confirmarCompra(novaVersao) {
        itens = [];
        versao = Number(novaVersao ?? versao + 1);
        carregado = true;
        salvarCache();
    }

    function listar() { return [...itens]; }
    function totalItens() { return itens.reduce((total, item) => total + Number(item.quantidade || 0), 0); }
    function versaoAtual() { return versao; }

    window.ShopwiseCarrinho = { iniciar, adicionar, definirQuantidade, remover, limpar, confirmarCompra, listar, totalItens, versaoAtual };
})();
