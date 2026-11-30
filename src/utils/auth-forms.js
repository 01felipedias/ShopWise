(() => {
    const onlyDigits = value => String(value || '').replace(/\D/g, '');

    function formatCep(value) {
        const digits = onlyDigits(value).slice(0, 8);
        return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
    }

    function validarDocumento(input) {
        let mensagem = '';
        if (input.dataset.document === 'cep') {
            if (input.value && onlyDigits(input.value).length !== 8) mensagem = 'O CEP deve ter 8 números.';
        }
        input.setCustomValidity(mensagem);
        input.classList.toggle('auth-invalid', Boolean(mensagem));
    }

    document.querySelectorAll('[data-mask]').forEach(input => {
        const mask = input.dataset.mask;
        const formatters = { cep: formatCep };
        const format = formatters[mask];
        if (!format) return;

        input.value = format(input.value);
        input.addEventListener('input', () => {
            const inicio = input.selectionStart;
            const anterior = input.value;
            input.value = format(input.value);
            validarDocumento(input);
            if (document.activeElement === input && inicio === anterior.length) {
                input.setSelectionRange(input.value.length, input.value.length);
            }
        });
        input.addEventListener('blur', () => validarDocumento(input));
    });

    document.querySelectorAll('[data-toggle-password]').forEach(button => {
        button.addEventListener('click', () => {
            const input = button.closest('.password-input-wrap')?.querySelector('input');
            if (!input) return;
            const mostrar = input.type === 'password';
            input.type = mostrar ? 'text' : 'password';
            button.setAttribute('aria-label', `${mostrar ? 'Ocultar' : 'Mostrar'} senha`);
            button.setAttribute('aria-pressed', String(mostrar));
            button.querySelector('[data-eye-open]')?.toggleAttribute('hidden', mostrar);
            button.querySelector('[data-eye-closed]')?.toggleAttribute('hidden', !mostrar);
            input.focus();
        });
    });

    document.querySelectorAll('[data-match-password]').forEach(input => {
        const senha = document.getElementById(input.dataset.matchPassword);
        if (!senha) return;
        const validar = () => input.setCustomValidity(
            input.value && input.value !== senha.value ? 'As senhas não coincidem.' : ''
        );
        const atualizarValidacao = () => {
            validar();
            input.classList.toggle('auth-invalid', !input.validity.valid && Boolean(input.value));
        };
        input.addEventListener('input', atualizarValidacao);
        senha.addEventListener('input', atualizarValidacao);
    });

    const cepLoja = document.querySelector('[data-autofill-address]');
    if (cepLoja) {
        const feedbackCep = document.getElementById('cepLookupFeedback');
        const camposEndereco = {
            logradouro: document.getElementById('enderecoLoja'),
            bairro: document.getElementById('bairroLoja'),
            localidade: document.getElementById('cidadeLoja'),
            uf: document.getElementById('estadoLoja')
        };
        let ultimoCepConsultado = '';
        let numeroConsulta = 0;
        let preenchidosPeloCep = {};

        function limparCamposPreenchidosPeloCep() {
            Object.entries(preenchidosPeloCep).forEach(([campo, valor]) => {
                if (camposEndereco[campo]?.value === valor) camposEndereco[campo].value = '';
            });
            preenchidosPeloCep = {};
        }

        function consultarViaCep(cep) {
            return new Promise((resolve, reject) => {
                const callback = `shopwiseCep${Date.now()}${Math.random().toString(36).slice(2)}`;
                const script = document.createElement('script');
                const encerrar = () => {
                    clearTimeout(temporizador);
                    delete window[callback];
                    script.remove();
                };
                const temporizador = setTimeout(() => {
                    encerrar();
                    reject(new Error('Tempo limite da consulta do CEP.'));
                }, 8000);

                window[callback] = dados => {
                    encerrar();
                    resolve(dados);
                };
                script.onerror = () => {
                    encerrar();
                    reject(new Error('Falha na consulta do CEP.'));
                };
                script.src = `https://viacep.com.br/ws/${cep}/json/?callback=${callback}`;
                document.body.appendChild(script);
            });
        }

        async function preencherEnderecoPorCep() {
            const cep = onlyDigits(cepLoja.value);
            if (cep.length !== 8 || cep === ultimoCepConsultado) return;

            ultimoCepConsultado = cep;
            const consultaAtual = ++numeroConsulta;
            limparCamposPreenchidosPeloCep();
            feedbackCep.textContent = 'Buscando endereço…';
            feedbackCep.classList.remove('error');

            try {
                const dados = await consultarViaCep(cep);
                if (consultaAtual !== numeroConsulta || onlyDigits(cepLoja.value) !== cep) return;
                if (dados.erro) {
                    feedbackCep.textContent = 'CEP não encontrado. Você pode preencher o endereço manualmente.';
                    feedbackCep.classList.add('error');
                    return;
                }

                Object.keys(camposEndereco).forEach(campo => {
                    const input = camposEndereco[campo];
                    const valor = dados[campo]?.trim();
                    if (input && valor && !input.value.trim()) {
                        input.value = valor;
                        preenchidosPeloCep[campo] = valor;
                    }
                });
                feedbackCep.textContent = 'Endereço preenchido. Confira os dados.';
            } catch (erro) {
                if (consultaAtual !== numeroConsulta) return;
                ultimoCepConsultado = '';
                feedbackCep.textContent = 'Não foi possível consultar o CEP. Preencha o endereço manualmente.';
                feedbackCep.classList.add('error');
            }
        }

        cepLoja.addEventListener('input', () => {
            const cepAtual = onlyDigits(cepLoja.value);
            if (cepAtual !== ultimoCepConsultado) {
                numeroConsulta++;
                ultimoCepConsultado = '';
                limparCamposPreenchidosPeloCep();
                feedbackCep.textContent = '';
                feedbackCep.classList.remove('error');
            }
        });
        cepLoja.addEventListener('blur', preencherEnderecoPorCep);
    }
})();
