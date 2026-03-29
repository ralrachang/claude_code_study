#import <React/RCTBridgeModule.h>

/**
 * AlarmModule Objective-C 브리지
 *
 * Swift 클래스를 React Native에 노출시키기 위한 브리지 파일입니다.
 * RCT_EXTERN_MODULE 매크로로 AlarmModule을 등록하고,
 * RCT_EXTERN_METHOD 매크로로 각 메서드를 선언합니다.
 */
RCT_EXTERN_MODULE(AlarmModule, NSObject)

RCT_EXTERN_METHOD(startAlarm)
RCT_EXTERN_METHOD(stopAlarm)
