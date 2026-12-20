plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "uz.tikuvcad.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "uz.tikuvcad.app.preview3"
        minSdk = 23
        targetSdk = 35
        versionCode = 64
        versionName = "0.53.6-stage76"
    }

    signingConfigs {
        create("release") {
            val ks = System.getenv("TIKUVCAD_KEYSTORE_PATH")
            if (!ks.isNullOrBlank()) {
                storeFile = file(ks)
                storePassword = System.getenv("TIKUVCAD_STORE_PASSWORD")
                keyAlias = System.getenv("TIKUVCAD_KEY_ALIAS")
                keyPassword = System.getenv("TIKUVCAD_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}
