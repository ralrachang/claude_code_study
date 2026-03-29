package com.findmyphone

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

/**
 * AlarmPackage — AlarmModule을 React Native에 등록하는 패키지
 *
 * 사용 방법: MainApplication.kt의 getPackages()에 추가
 *
 * override fun getPackages(): List<ReactPackage> {
 *     return PackageList(this).packages.apply {
 *         add(AlarmPackage())  // ← 이 줄 추가
 *     }
 * }
 */
class AlarmPackage : ReactPackage {
    override fun createNativeModules(
        reactContext: ReactApplicationContext,
    ): List<NativeModule> = listOf(AlarmModule(reactContext))

    override fun createViewManagers(
        reactContext: ReactApplicationContext,
    ): List<ViewManager<*, *>> = emptyList()
}
