package br.com.shopwise.app;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.AtomicFile;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

@CapacitorPlugin(name = "ShopWiseCofre")
public class ShopWiseCofrePlugin extends Plugin {
    private static final String ALIAS = "shopwise_session_aes_v1";
    private static final String TRANSFORMACAO = "AES/GCM/NoPadding";
    private static final int IV_BYTES = 12;

    private String chave(PluginCall call) {
        String valor = call.getString("chave");
        if (!"shopwise_token".equals(valor) &&
            !"shopwise_cliente_token".equals(valor) &&
            !"shopwise_supermercado_token".equals(valor)) {
            throw new IllegalArgumentException("Chave invalida");
        }
        return valor;
    }

    private AtomicFile arquivo(String chave) {
        return new AtomicFile(new File(getContext().getNoBackupFilesDir(), "cofre_" + chave));
    }

    private SecretKey segredo(boolean criar) throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias(ALIAS)) return (SecretKey) ks.getKey(ALIAS, null);
        if (!criar) throw new IllegalStateException("Chave indisponivel");
        KeyGenerator gerador = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        gerador.init(new KeyGenParameterSpec.Builder(ALIAS,
            KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setKeySize(256)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setRandomizedEncryptionRequired(true)
            .build());
        return gerador.generateKey();
    }

    @PluginMethod
    public synchronized void gravar(PluginCall call) {
        try {
            String chave = chave(call);
            String valor = call.getString("valor");
            if (valor == null || valor.isEmpty() || valor.length() > 16384) {
                throw new IllegalArgumentException("Valor invalido");
            }
            Cipher cipher = Cipher.getInstance(TRANSFORMACAO);
            cipher.init(Cipher.ENCRYPT_MODE, segredo(true));
            cipher.updateAAD(chave.getBytes(StandardCharsets.UTF_8));
            byte[] iv = cipher.getIV();
            if (iv.length != IV_BYTES) throw new IllegalStateException("IV invalido");
            byte[] cifrado = cipher.doFinal(valor.getBytes(StandardCharsets.UTF_8));
            AtomicFile arquivo = arquivo(chave);
            FileOutputStream out = null;
            try {
                out = arquivo.startWrite();
                out.write(iv);
                out.write(cifrado);
                arquivo.finishWrite(out);
            } catch (Exception e) {
                if (out != null) arquivo.failWrite(out);
                throw e;
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Nao foi possivel gravar a sessao segura.");
        }
    }

    @PluginMethod
    public synchronized void ler(PluginCall call) {
        try {
            String chave = chave(call);
            byte[] dados;
            try {
                dados = arquivo(chave).readFully();
            } catch (FileNotFoundException ausente) {
                call.resolve(new JSObject());
                return;
            }
            if (dados.length < IV_BYTES + 16 || dados.length > 65536) {
                throw new IllegalStateException("Registro invalido");
            }
            Cipher cipher = Cipher.getInstance(TRANSFORMACAO);
            cipher.init(Cipher.DECRYPT_MODE, segredo(false),
                new GCMParameterSpec(128, Arrays.copyOfRange(dados, 0, IV_BYTES)));
            cipher.updateAAD(chave.getBytes(StandardCharsets.UTF_8));
            byte[] claro = cipher.doFinal(dados, IV_BYTES, dados.length - IV_BYTES);
            JSObject resultado = new JSObject();
            resultado.put("valor", new String(claro, StandardCharsets.UTF_8));
            call.resolve(resultado);
        } catch (Exception e) {
            call.reject("Nao foi possivel restaurar a sessao segura.");
        }
    }

    @PluginMethod
    public synchronized void apagar(PluginCall call) {
        try {
            AtomicFile arquivo = arquivo(chave(call));
            arquivo.delete();
            File base = arquivo.getBaseFile();
            if (base.exists() || new File(base.getPath() + ".bak").exists() ||
                new File(base.getPath() + ".new").exists()) {
                throw new IllegalStateException("Falha ao excluir sessao");
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Nao foi possivel excluir a sessao segura.");
        }
    }
}
