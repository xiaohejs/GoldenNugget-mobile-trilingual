#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>

/// Writes the target snow image and CAEmitterCell configuration into the app's
/// Documents folder so SpringBoard can load them by path during RemoteCall.
void DemoPrepareSnowAssets(void);

/// Live UI log sink. The sink is called on the emitting thread; the UI hops
/// to the main queue. Passing nil removes the sink.
typedef void (^DemoLogSink)(NSString * _Nonnull line);
void DemoSetLogSink(DemoLogSink _Nullable sink);

/// Append one line to Documents/Demo.log and the live UI sink.
void DemoLogLine(NSString * _Nonnull line);

/// Device/build metadata for the status cards.
NSString * _Nonnull DemoDeviceMachine(void);
NSString * _Nonnull DemoDeviceBuild(void);

// UI phases reported to SwiftUI. Keep in sync with content_view.swift.
typedef NS_ENUM(NSInteger, DemoPhase) {
    DemoPhaseIdle = 0,
    DemoPhaseKASLR = 1,
    DemoPhaseExploit = 2,
    DemoPhaseFind = 3,
    DemoPhaseRemoteCall = 4,   // remotecall'ing... (1/3)
    DemoPhaseDone = 5,
    DemoPhaseFailed = 6,
    DemoPhaseRemoteCall2 = 7,  // remotecall'ing... (2/3)
    DemoPhaseRemoteCall3 = 8,  // remotecall'ing... (3/3)
};

/// Runs KASLR + the kernel exploit (via the KRW engine) and then the RemoteCall
/// overlay demo.  Executes on a background queue; the block is called on that
/// queue and must hop to the main queue itself.
void RemoteCallRun(void (^phase)(DemoPhase phase));

/// Initializes KRW, proves the live RemoteCall layout, verifies that runtime
/// reads use the socket carrier, then restores all KRW-owned kernel state.
void KRWSelfTestRun(void (^completion)(BOOL passed));

/// Runs one SpringBoard getpid RemoteCall without creating the overlay. The
/// test restores the target and KRW state before reporting completion.
void RCGetPIDSelfTestRun(void (^completion)(BOOL passed));
