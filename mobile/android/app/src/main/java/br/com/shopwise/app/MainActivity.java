package br.com.shopwise.app;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(ShopWiseCofrePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
