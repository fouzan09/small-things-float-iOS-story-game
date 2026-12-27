# Regenerates SmallThingsFloat.xcodeproj (gem install xcodeproj). You only need this if the project file is lost.
require 'xcodeproj'
Dir.chdir(__dir__)
pr = Xcodeproj::Project.new('SmallThingsFloat.xcodeproj')
t = pr.new_target(:application, 'SmallThingsFloat', :ios, '16.0', nil, :swift)
t.frameworks_build_phase.clear # Swift links system frameworks by itself
pr.frameworks_group.clear
g = pr.main_group.new_group('SmallThingsFloat', 'SmallThingsFloat')
t.add_file_references(%w[App.swift GameViewController.swift].map { |f| g.new_file(f) })
g.new_file('Info.plist')
web = g.new_reference('Web'); web.last_known_file_type = 'folder'
t.add_resources([g.new_file('Assets.xcassets'), g.new_file('PrivacyInfo.xcprivacy'), web])
t.build_configurations.each do |c|
  c.build_settings.merge!(
    'PRODUCT_BUNDLE_IDENTIFIER' => 'com.yourname.smallthingsfloat', 'PRODUCT_NAME' => '$(TARGET_NAME)',
    'INFOPLIST_FILE' => 'SmallThingsFloat/Info.plist', 'GENERATE_INFOPLIST_FILE' => 'NO',
    'ASSETCATALOG_COMPILER_APPICON_NAME' => 'AppIcon', 'ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME' => 'AccentColor',
    'MARKETING_VERSION' => '1.0', 'CURRENT_PROJECT_VERSION' => '1', 'SWIFT_VERSION' => '5.0',
    'TARGETED_DEVICE_FAMILY' => '1,2', 'CODE_SIGN_STYLE' => 'Automatic', 'DEVELOPMENT_TEAM' => '',
    'SUPPORTS_MACCATALYST' => 'NO', 'LD_RUNPATH_SEARCH_PATHS' => ['$(inherited)', '@executable_path/Frameworks'])
end
pr.root_object.attributes['LastUpgradeCheck'] = '2600'
pr.root_object.development_region = 'en-GB'
pr.root_object.known_regions = %w[en-GB Base]
s = Xcodeproj::XCScheme.new; s.add_build_target(t); s.set_launch_target(t)
pr.save; s.save_as(pr.path, 'SmallThingsFloat', true)
